require('dotenv').config()

const { Telegraf, Markup } = require('telegraf')

const bot = new Telegraf(process.env.BOT_TOKEN)

const ADMIN_ID = '318402739'
const userState = {}

function mainKeyboard() {
  return Markup.keyboard([
    ['🛒 خرید سرویس'],
    ['📲 دانلود اپلیکیشن'],
    ['🔙 بازگشت']
  ]).resize()
}

bot.start((ctx) => {
  userState[ctx.from.id] = {}

  ctx.reply(
    `🌐 به ایران گارد VPN خوش آمدید

🚀 تجربه‌ای متفاوت از اتصال امن و پایدار

این سرویس با بسیاری از VPNهای معمولی تفاوت دارد و از اپلیکیشن اختصاصی استفاده می‌کند تا اتصال راحت‌تر و پایدارتر داشته باشید.

🔐 امنیت و پایداری بالا
⚡ اتصال سریع و مناسب استفاده روزمره
📱 استفاده از اپلیکیشن اختصاصی
📦 دریافت فایل و QR Code

ℹ️ توجه:
کانفیگ‌های برنامه‌های دیگر معمولاً داخل این اپلیکیشن قابل استفاده نیستند.

💰 قیمت هر گیگ: ۲۰۰ هزار تومان
📦 خرید از ۱ تا ۵۰۰ گیگ

برای شروع روی «🛒 خرید سرویس» بزنید.`,
    mainKeyboard()
  )
})

bot.hears('📲 دانلود اپلیکیشن', (ctx) => {
  ctx.reply(`📲 دانلود اپلیکیشن ایران گارد VPN

برای استفاده از سرویس، ابتدا اپلیکیشن را نصب کنید:

http://193.151.158.147/iranguardvpn-android.apk

بعد از نصب، فایل یا QR Code ارسال‌شده را داخل برنامه وارد کنید.

ℹ️ توجه:
کانفیگ‌های برنامه‌های دیگر معمولاً داخل این اپلیکیشن قابل استفاده نیستند.`)
})

bot.hears('🛒 خرید سرویس', (ctx) => {
  userState[ctx.from.id] = {
    step: 'WAITING_GB'
  }

  ctx.reply(
    'تعداد گیگ مورد نظر را وارد کنید (از 1 تا 500)',
    mainKeyboard()
  )
})

bot.hears('🔙 بازگشت', (ctx) => {
  userState[ctx.from.id] = {}

  ctx.reply(
    'به منوی اصلی برگشتید ✅',
    mainKeyboard()
  )
})

bot.command('send', (ctx) => {
  if (String(ctx.from.id) !== ADMIN_ID) return

  const text = ctx.message.text.split(' ')

  if (!text[1]) {
    return ctx.reply(
      'آیدی کاربر را وارد کن\nمثال:\n/send 123456789'
    )
  }

  userState[ctx.from.id] = {
    step: 'WAITING_SEND',
    targetId: text[1]
  }

  ctx.reply('حالا فایل، عکس یا متن را بفرست')
})

bot.on('text', async (ctx) => {
  if (ctx.message.text.startsWith('/send')) return

  const state = userState[ctx.from.id]
  if (!state) return

  // خرید سرویس
  if (state.step === 'WAITING_GB') {
    const gb = Number(ctx.message.text)

    if (isNaN(gb)) {
      return ctx.reply('لطفاً فقط عدد وارد کنید')
    }

    if (gb < 1 || gb > 500) {
      return ctx.reply('عدد باید بین 1 تا 500 باشد')
    }

    const amount = gb * 200000

    userState[ctx.from.id] = {
      step: 'WAITING_RECEIPT',
      gb,
      amount
    }

    return ctx.reply(`💳 مبلغ ${amount.toLocaleString()} تومان

به شماره کارت زیر واریز شود:

6219861927841907

بعد از واریز مبلغ، فیش پرداخت را ارسال کنید.`)
  }

  // ارسال متن به مشتری
  if (
    state.step === 'WAITING_SEND' &&
    String(ctx.from.id) === ADMIN_ID
  ) {
    try {
      await bot.telegram.sendMessage(
        state.targetId,
        ctx.message.text
      )

      ctx.reply('✅ برای مشتری ارسال شد')
      userState[ctx.from.id] = {}
    } catch {
      ctx.reply('❌ ارسال نشد')
    }
  }
})

bot.on('photo', async (ctx) => {
  const state = userState[ctx.from.id]
  if (!state) return

  // فیش مشتری
  if (state.step === 'WAITING_RECEIPT') {
    const photo =
      ctx.message.photo[
        ctx.message.photo.length - 1
      ].file_id

    await bot.telegram.sendPhoto(
      ADMIN_ID,
      photo,
      {
        caption: `🧾 فیش جدید

👤 کاربر: ${ctx.from.first_name}
🆔 آیدی: ${ctx.from.id}
📦 حجم: ${state.gb} گیگ
💰 مبلغ: ${state.amount.toLocaleString()} تومان`
      }
    )
ctx.reply(`✅ فیش دریافت شد

لطفاً منتظر بمانید
در حال ساخت کانفیگ...`)
    userState[ctx.from.id] = {}
    return
  }

  // ارسال عکس به مشتری
  if (
    state.step === 'WAITING_SEND' &&
    String(ctx.from.id) === ADMIN_ID
  ) {
    try {
      const photo =
        ctx.message.photo[
          ctx.message.photo.length - 1
        ].file_id

      await bot.telegram.sendPhoto(
        state.targetId,
        photo
      )

      ctx.reply('✅ برای مشتری ارسال شد')
      userState[ctx.from.id] = {}
    } catch {
      ctx.reply('❌ ارسال نشد')
    }
  }
})

bot.on('document', async (ctx) => {
  const state = userState[ctx.from.id]

  if (
    !state ||
    state.step !== 'WAITING_SEND'
  ) {
    return
  }

  try {
    await bot.telegram.sendDocument(
      state.targetId,
      ctx.message.document.file_id
    )

    ctx.reply('✅ برای مشتری ارسال شد')
    userState[ctx.from.id] = {}
  } catch {
    ctx.reply('❌ ارسال نشد')
  }
})
bot.on('document', (ctx) => {
  console.log(ctx.message.document.file_id)
})
bot.launch()

console.log('Bot Started...')

