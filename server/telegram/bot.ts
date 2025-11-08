import { Telegraf } from 'telegraf';
import { storage } from '../storage';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const GROUP_ID = process.env.TELEGRAM_GROUP_ID;
const REWARD_POINTS = parseInt(process.env.TELEGRAM_VERIFICATION_REWARD_POINTS || '100');

if (!BOT_TOKEN) {
  console.warn('⚠ TELEGRAM_BOT_TOKEN not set - Telegram bot disabled');
}

export const bot = BOT_TOKEN ? new Telegraf(BOT_TOKEN) : null;

interface PendingVerification {
  username: string;
  code: string;
  userId: string;
  timestamp: number;
}

const pendingVerifications = new Map<string, PendingVerification>();

export function generateVerificationCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export function createPendingVerification(username: string, userId: string): string {
  const code = generateVerificationCode();
  
  pendingVerifications.set(code, {
    username,
    code,
    userId,
    timestamp: Date.now(),
  });

  // Kodun 10 dakika sonra silinmesi
  setTimeout(() => {
    pendingVerifications.delete(code);
  }, 10 * 60 * 1000);

  return code;
}

export function initTelegramBot() {
  if (!bot) {
    console.log('Telegram bot is disabled (no token)');
    return;
  }

  // Kullanıcı bota ÖZEL MESAJ attığında (gruplardaki mesajları ignore et)
  bot.on('text', async (ctx) => {
    // Sadece özel mesajlara yanıt ver, grup mesajlarını ignore et
    if (ctx.chat.type !== 'private') {
      return; // Grup mesajlarına hiç yanıt verme
    }

    const messageText = ctx.message.text.trim();
    const telegramUserId = ctx.from.id.toString();
    const telegramUsername = ctx.from.username || ctx.from.first_name;

    // 6 haneli kod kontrolü
    if (/^\d{6}$/.test(messageText)) {
      const verification = pendingVerifications.get(messageText);

      if (!verification) {
        await ctx.reply('❌ Geçersiz veya süresi dolmuş kod. Lütfen yeni bir doğrulama başlatın.');
        return;
      }

      try {
        // Kullanıcının Telegram bilgilerini kaydet
        const existingVerification = await storage.getUserVerificationByPlatform(
          verification.userId,
          'telegram'
        );

        if (existingVerification && existingVerification.status === 'approved') {
          await ctx.reply('✅ Bu hesap zaten Telegram ile doğrulanmış!');
          pendingVerifications.delete(messageText);
          return;
        }

        // Yeni veya pending doğrulama kaydı oluştur/güncelle
        if (existingVerification) {
          // Mevcut pending kaydı onayla
          await storage.updateVerificationStatus(
            existingVerification.id,
            'approved',
            REWARD_POINTS
          );
        } else {
          // Yeni doğrulama kaydı oluştur
          await storage.createVerification({
            userId: verification.userId,
            platform: 'telegram',
            platformUsername: telegramUsername,
            status: 'approved',
            points: REWARD_POINTS,
            telegramUserId: telegramUserId,
          });
        }

        // Kullanıcıya ödül puanı ekle
        const currentPoints = await storage.getUserPoints(verification.userId);
        await storage.updateUserPoints(verification.userId, currentPoints + REWARD_POINTS);

        // Kullanıcıya başarı mesajı
        await ctx.reply(
          `✅ Doğrulama başarılı!\n\n` +
          `👤 Telegram: @${telegramUsername}\n` +
          `🌐 Site Hesabı: ${verification.username}\n` +
          `💰 ${REWARD_POINTS} puan kazandınız!`
        );

        // Gruba hoş geldin mesajı gönder
        if (GROUP_ID) {
          try {
            await ctx.telegram.sendMessage(
              GROUP_ID,
              `🎉 Aramıza hoş geldin @${telegramUsername}!\n\n` +
              `✨ Kullanıcı adı: ${verification.username}\n` +
              `🎁 ${REWARD_POINTS} OziCoin kazandı!`
            );
          } catch (error) {
            console.error('Gruba mesaj gönderilemedi:', error);
          }
        }

        pendingVerifications.delete(messageText);
      } catch (error) {
        console.error('Doğrulama hatası:', error);
        await ctx.reply('❌ Doğrulama sırasında bir hata oluştu. Lütfen daha sonra tekrar deneyin.');
      }
    } else {
      // Diğer mesajlar için yardım
      const helpUsername = ctx.from?.username ? `@${ctx.from.username}` : 'Kullanıcı';
      await ctx.reply(
        `👋 Merhaba ${helpUsername}!\n\n` +
        'Telegram hesabınızı doğrulamak için:\n' +
        '1. Web sitesinden "@ozisite_bot ile Doğrula" butonuna tıklayın\n' +
        '2. Size verilen 6 haneli kodu buraya gönderin\n\n' +
        'Örnek: 123456'
      );
    }
  });

  // /start komutu (sadece özel mesajlarda)
  bot.command('start', async (ctx) => {
    // Sadece özel mesajlara yanıt ver
    if (ctx.chat.type !== 'private') {
      return;
    }

    const startUsername = ctx.from?.username ? `@${ctx.from.username}` : 'Kullanıcı';
    await ctx.reply(
      `👋 Hoş geldin ${startUsername}!\n\n` +
      'Telegram hesabınızı doğrulamak için web sitesinden aldığınız 6 haneli kodu buraya gönderin.\n\n' +
      '💰 Doğrulama sonrası ' + REWARD_POINTS + ' puan kazanacaksınız!'
    );
  });

  // Hata yönetimi
  bot.catch((err: any) => {
    console.error('Telegram bot hatası:', err);
  });

  // Bot'u başlat
  console.log('🤖 Telegram bot başlatılıyor...');
  console.log(`📱 Grup ID: ${GROUP_ID}`);
  
  bot.launch()
    .then(() => {
      console.log('✅ Telegram bot başarıyla başlatıldı!');
    })
    .catch((err) => {
      console.error('❌ Telegram bot başlatılamadı:', err);
    });

  // Graceful stop
  process.once('SIGINT', () => bot?.stop('SIGINT'));
  process.once('SIGTERM', () => bot?.stop('SIGTERM'));
}

export { pendingVerifications };
