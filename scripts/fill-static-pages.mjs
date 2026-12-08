#!/usr/bin/env node
/**
 * Writes the real text of /about, /privacy, /terms and /contact into
 * src/messages/{uz,ru,en}.json as plain keys, because the i18n checker only
 * accepts string values (no nested arrays).
 *
 * Run once: node scripts/fill-static-pages.mjs
 */
import fs from 'node:fs';

/** Each flow of `|`-separated sentences becomes section1Body, section1Title, ... */
const content = {
  uz: {
    about: {
      title: 'Loyiha haqida',
      description:
        'TopImkon.uz Özbekistonlik talabalar va yoşlar uçun stipendiya, amaliyot, almaşinuv, grant va tanlovlarni bir joyda jamlaydi.',
      sections: [
        [
          'Nima uçun yaratilgan',
          'Özbekistonda mingdan ortiq imkoniyat bor, lekin ular turli saytlar, Telegram kanallari va universitet e’lonlarida tarqalgan.|Kerakli imkoniyatni topiş uçun katta vaqt sarflanadi.',
          'Bizning vazifamiz: sizga mos imkoniyatlarni bir neça daqiqada topiş, ishonçli manba bilan tanışiş va ariza beriş muddatini ötkazib yubormaslik.',
        ],
        [
          'Nima qilamiz',
          'Har bir e’lonni rasmiy manbadan tekshiramiz va manba havolasini körsatamiz.',
          'Öz sözlarimiz bilan qisqa tavsif yozamiz — matnni boshqa saytdan köçirmaymiz.',
          'Talablar röyxati orqali e’londa körsatilgan şartlarga javob berişingizni teksiriş imkoniyatini beramiz.',
          'Röyxatdan ötganlar imkoniyatlarni saqlab, muddatni kuzatib boradi.',
        ],
        [
          'Kim uçun',
          'Bakalavr va magistratura talabalari, PhD izlanuvçilari, yaqinda öqşini bitirganlar va ish hayotini boshlayotganlar.',
        ],
        [
          'Prinsiplar',
          'Haqiqiy ma’lumot: muddatni öylab topmaymiz — rasmiy manbada yozilmagan bölsa, “aniq emas” deb belgilaymiz.',
          'Bepul: barcha imkoniyatlar, qidiriş va saqlaş bepul.',
          'Ma’lumot nazorati: profilingizni istalgan vaqtda yuklab olish yoki hisobni öçiriş mumkin.',
        ],
      ],
    },
    privacy: {
      title: 'Maxfiylik siyosati',
      description: 'Qanday ma’lumot yiğamiz va undan qanday foydalanamiz. Oxirgi yangilaniş: 2026-12-08.',
      sections: [
        [
          'Qanday ma’lumot yiğamiz',
          'Hisob: email, parol (šifrlangan), köriniş tili va mavzu.',
          'Profil: ta’lim darajasi, universitet, yönaliş, GPA, tillar, qiziqişlar va moliyalaştiriş ehtiyoji — bularni siz özingiz kiritasiz.',
          'Faoliyat: saqlangan imkoniyatlar, yuborilgan takliflar va şikoyatlar.',
          'Texnik: xavfsizlik uchun IP manzil va qurilma turi server jurnallarida saqlanişi mumkin.',
        ],
        [
          'Nima uçun işlatamiz',
          'Hisobni yuritish va kirishni himoyalash.',
          'Saytni yaxşilaş va xatolarni topiş.',
          'Sizga mos imkoniyatlarni körsatiş — bu funksiya işga tuşganda va faqat sizning tanlovingiz bilan.',
          'Sizning roziligingizsiz ma’lumotni uçinçi tarafga marketing maqsadida sotmaymiz.',
        ],
        [
          'Qayerda saqlanadi',
          'Ma’lumotlar Evropa Ittifoqida joylaşgan ma’lumotlar bazasida (Supabase) va sayt hostinşida saqlanadi.',
          'Email yuboriş uçun pochta hizmati işlatiladi; u faqat xat yuboriş uçun kerakli ma’lumotni oladi.',
        ],
        [
          'Sizning huquqlaringiz',
          'Profilingizni JSON fayl sifatida yuklab olish — Profil sahifasidagi “Eksport” tugmasi.',
          'Hisobni va unga boğliq ma’lumotlarni öçiriş — Profil sahifasidagi “Hisobni öçiriş” tugmasi (bu amalni qaytarib bölmaydi).',
          'Savollar uçun Aloqa sahifasi orqali yözlaniş.',
        ],
        [
          'Saqlaniş muddati',
          'Hisob açiq bölgan davrda ma’lumot saqlanadi; öçirilgandan söng 30 kun içida zaxira nusxalardan öçiriladi.',
        ],
      ],
    },
    terms: {
      title: 'Foydalaniş şartlari',
      description: 'Saytdan foydalaniş qoidalari. Oxirgi yangilaniş: 2026-12-08.',
      sections: [
        [
          'Xizmat haqida',
          'TopImkon.uz Özbekistonlik talabalar va yoşlar uçun stipendiya, amaliyot, grant, tanlov va boşqa imkoniyatlarni jamlaydi. Xizmat bepul.',
          'Biz imkoniyatlarni taklif qilmaymiz va arizalarni qabul qilmaymiz — arizalar rasmiy tashkilot saytida yuboriladi.',
        ],
        [
          'Ma’lumotning aniqligi',
          'E’lonni rasmiy manbadan tekshiramiz va havolani körsatamiz, lekin tashkilot öz şartlarini özgartirişi mumkin.',
          'Ariza berişdan oldin rasmiy saytda şartlarni va muddatni albatta tekshiring.',
          'Saytda xato körsangiz, e’lon sahifasidagi “Şikoyat qiliş” orqali xabar beriş mumkin.',
        ],
        [
          'Hisob va xulq',
          'Hisob ma’lumotlarini özingiz himoya qilasiz va toğri kiritasiz.',
          'Yolgön taklif yuboriş, spam yoki boshqa foydalanuvçilarga zarar yetkaziş taqiqlanadi.',
          'Qoidalar buzilsa, hisob cheklanişi yoki öçirilişi mumkin.',
        ],
        [
          'Javobgarlik',
          'Xizmat “bor holicha” taqdim etiladi. Texnik uzilişlar uçun sulamaymiz, lekin xatoni tezda tuzatişga harakat qilamiz.',
          'Boşqa saytlar mazmuni uçun TopImkon.uz javobgar emas.',
        ],
        [
          'Özgarişlar',
          'Şartlar yangilansa, sahifada yangilaniş sanasi körsatiladi. Muhim özgarişlar haqida email orqali xabar beriladi.',
        ],
      ],
    },
    contact: {
      title: 'Aloqa',
      description: 'Savol, taklif va xatolar haqida yözlaniş.',
      sections: [
        ['Email', 'Savollar uçun: support@topimkon.uz', 'Xato haqida yözayotganda manbani va e’lon havolasini qöşib yuboriş — tezroq yordam beramiz.'],
        [
          'Taklif qiliş',
          'Yangi imkoniyat taklif qiliş uchun “Imkoniyat taklif qiliş” sahifasidagi formadan foydalaniş; röyxatdan ötiş talab qilinadi.',
        ],
        [
          'Xato haqida',
          'Muddati ötgan, notoğri ma’lumot yoki firibgarlikdan şubhalansangiz, imkoniyat sahifasidagi “Şikoyat qiliş” formasidan foydalaniş — biz tekshiramiz.',
        ],
        ['Javob vaqti', 'Ish kunlari xatlarga 48 soat içida javob berişga harakat qilamiz.'],
      ],
    },
  },
  ru: {
    about: {
      title: 'О проекте',
      description:
        'TopImkon.uz собирает стипендии, стажировки, обмены, гранты и конкурсы для студентов и молодёжи Узбекистана в одном месте.',
      sections: [
        [
          'Зачем создан TopImkon.uz',
          'В Узбекистане тысячи возможностей, но они разбросаны по разным сайтам, Telegram-каналам и объявлениям вузов.|Поиск нужного варианта занимает часы.',
          'Наша цель — помочь найти подходящие возможности за пару минут, показать надёжный источник и не пропустить дедлайн.',
        ],
        [
          'Что мы делаем',
          'Проверяем каждое объявление по официальному источнику и даём ссылку на него.',
          'Пишем короткие описания своими словами — не копируем тексты с других сайтов.',
          'Показываем список требований, чтобы вы поняли, подходите ли вы под условия.',
          'Авторизованные пользователи сохраняют возможности и следят за дедлайнами.',
        ],
        [
          'Для кого',
          'Студенты бакалавриата и магистратуры, аспиранты, недавние выпускники и специалисты в начале карьеры.',
        ],
        [
          'Принципы',
          'Честные данные: если дедлайна нет в источнике — так и пишем, «не указан».',
          'Бесплатно: все возможности, поиск и сохранение бесплатны.',
          'Контроль данных: профиль можно выгрузить или удалить в любой момент.',
        ],
      ],
    },
    privacy: {
      title: 'Политика конфиденциальности',
      description: 'Какие данные мы собираем и как их используем. Обновлено: 2026-12-08.',
      sections: [
        [
          'Какие данные мы собираем',
          'Аккаунт: email, пароль (зашифрован), язык и тема интерфейса.',
          'Профиль: уровень обучения, вуз, направление, GPA, языки, интересы и потребность в финансировании — вы вводите их сами.',
          'Действия: сохранённые возможности, предложения и жалобы.',
          'Технические данные: IP-адрес и тип устройства могут попадать в серверные журналы для безопасности.',
        ],
        [
          'Для чего используем',
          'Для ведения аккаунта и защиты входа.',
          'Для улучшения сайта и поиска ошибок.',
          'Для показа подходящих возможностей — когда эта функция запущена и с вашего выбора.',
          'Мы не продаём ваши данные третьим лицам без вашего согласия.',
        ],
        [
          'Где хранятся данные',
          'Данные хранятся в базе в ЕС (Supabase) и на хостинге сайта.',
          'Для отправки писем используется почтовый сервис; он получает только данные, нужные для доставки.',
        ],
        [
          'Ваши права',
          'Выгрузить профиль в JSON — кнопка «Экспорт» на странице профиля.',
          'Удалить аккаунт и связанные данные — «Удалить аккаунт» (действие необратимо).',
          'Связаться по вопросам через страницу «Контакты».',
        ],
        [
          'Сроки хранения',
          'Данные хранятся, пока аккаунт активен; после удаления они удаляются из резервных копий в течение 30 дней.',
        ],
      ],
    },
    terms: {
      title: 'Условия использования',
      description: 'Правила использования сайта. Обновлено: 2026-12-08.',
      sections: [
        [
          'О сервисе',
          'TopImkon.uz собирает стипендии, стажировки, гранты и конкурсы для студентов и молодёжи Узбекистана. Сервис бесплатный.',
          'Мы не проводим отбор и не принимаем заявки — заявка подаётся на официальном сайте организации.',
        ],
        [
          'Точность данных',
          'Мы проверяем объявления по официальному источнику и даём ссылку, но организация может изменить условия.',
          'Перед подачей заявки обязательно проверьте условия и дедлайн на официальном сайте.',
          'Нашли ошибку — сообщите через «Пожаловаться» на странице объявления.',
        ],
        [
          'Аккаунт и поведение',
          'Вы отвечаете за сохранность и достоверность данных аккаунта.',
          'Запрещены ложные предложения, спам и любые действия, вредящие другим пользователям.',
          'При нарушении правил аккаунт может быть ограничен или удалён.',
        ],
        [
          'Ответственность',
          'Сервис предоставляется «как есть». Мы не гарантируем постоянную доступность, но стараемся быстро устранять ошибки.',
          'TopImkon.uz не отвечает за содержимое других сайтов.',
        ],
        [
          'Изменения',
          'При обновлении условий на этой странице будет указана дата. О важных изменениях мы сообщим по email.',
        ],
      ],
    },
    contact: {
      title: 'Контакты',
      description: 'Вопросы, предложения и сообщения об ошибках.',
      sections: [
        ['Email', 'Для вопросов: support@topimkon.uz', 'В письме об ошибке укажите источник и ссылку на объявление — так мы ответим быстрее.'],
        ['Предложить возможность', 'Отправьте новую возможность через форму на странице «Предложить возможность». Нужна регистрация.'],
        [
          'Сообщить об ошибке',
          'Если дедлайн прошёл, данные неверны или объявление выглядит мошенническим — используйте форму «Пожаловаться» на странице объявления. Мы проверим.',
        ],
        ['Время ответа', 'Стараемся отвечать на письма в течение 48 часов в рабочие дни.'],
      ],
    },
  },
  en: {
    about: {
      title: 'About',
      description:
        'TopImkon.uz gathers scholarships, internships, exchanges, grants and competitions for students and young people from Uzbekistan in one place.',
      sections: [
        [
          'Why we built it',
          'Uzbekistan has thousands of opportunities, but they are scattered across websites, Telegram channels and university notices.|Finding the right one takes hours.',
          'Our goal: help you find the opportunities that fit you in a few minutes, see a trustworthy source, and never miss an application deadline.',
        ],
        [
          'What we do',
          'We check every listing against its official source and show that link.',
          'We write short summaries in our own words — we never paste text from other sites.',
          'A requirements list shows the conditions stated in the listing.',
          'Signed-in users can save opportunities and follow deadlines.',
        ],
        [
          'Who it is for',
          'Bachelor’s and master’s students, PhD researchers, recent graduates and early-career professionals.',
        ],
        [
          'Principles',
          'Honest data: if a deadline is not on the official page, we say it is unknown.',
          'Free: every opportunity, search and saving is free.',
          'Control of your data: download or delete your profile at any time.',
        ],
      ],
    },
    privacy: {
      title: 'Privacy policy',
      description: 'What data we collect and how we use it. Last updated: 2026-12-08.',
      sections: [
        [
          'What we collect',
          'Account: email, password (hashed), interface language and theme.',
          'Profile: study level, university, field, GPA, languages, interests and funding need — you enter these yourself.',
          'Activity: saved opportunities, suggestions and reports.',
          'Technical data: IP address and device type may appear in server logs for security.',
        ],
        [
          'How we use it',
          'To run your account and protect sign-in.',
          'To improve the site and find errors.',
          'To show opportunities that fit you — once that feature launches, and with your choice.',
          'We never sell your data to third parties without your consent.',
        ],
        [
          'Where data is stored',
          'Data is stored in a database hosted in the EU (Supabase) and on the site host.',
          'A mail service receives only the data needed to deliver emails.',
        ],
        [
          'Your rights',
          'Download your profile as JSON — the “Export” button on the profile page.',
          'Delete your account and its data — “Delete account” (this cannot be undone).',
          'Contact us through the “Contact” page.',
        ],
        [
          'Retention',
          'Data is kept while your account is active; after deletion it is removed from backups within 30 days.',
        ],
      ],
    },
    terms: {
      title: 'Terms of use',
      description: 'Rules for using the site. Last updated: 2026-12-08.',
      sections: [
        [
          'About the service',
          'TopImkon.uz gathers scholarships, internships, grants and competitions for students and young people from Uzbekistan. The service is free.',
          'We do not run selection and do not accept applications — you apply on the organization’s official site.',
        ],
        [
          'Accuracy of information',
          'We check listings against the official source and link to it, but an organization may change its conditions.',
          'Always check the conditions and deadline on the official site before applying.',
          'Found an error? Report it with the “Report” form on the listing page.',
        ],
        [
          'Account and conduct',
          'You are responsible for keeping your account details safe and accurate.',
          'False suggestions, spam and anything that harms other users are prohibited.',
          'If the rules are broken, an account may be limited or removed.',
        ],
        [
          'Liability',
          'The service is provided “as is”. We do not guarantee it will always be available, but we fix problems quickly.',
          'TopImkon.uz is not responsible for the content of other sites.',
        ],
        [
          'Changes',
          'When these terms change, the date on this page is updated. Important changes will be announced by email.',
        ],
      ],
    },
    contact: {
      title: 'Contact',
      description: 'Questions, suggestions and error reports.',
      sections: [
        ['Email', 'Questions: support@topimkon.uz', 'For error reports, include the source and the listing link — we will answer faster.'],
        ['Suggest an opportunity', 'Send a new opportunity through the form on the “Suggest an opportunity” page. An account is required.'],
        [
          'Report a mistake',
          'If a deadline has passed, the details are wrong or a listing looks like a scam, use the “Report” form on the listing page. We will check it.',
        ],
        ['Response time', 'We aim to answer emails within 48 hours on working days.'],
      ],
    },
  },
};

for (const locale of ['uz', 'ru', 'en']) {
  const file = `src/messages/${locale}.json`;
  const json = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const page of ['about', 'privacy', 'terms', 'contact']) {
    const data = content[locale][page];
    const out = { title: data.title, description: data.description };
    out.sectionCount = String(data.sections.length);
    data.sections.forEach(([title, ...body], index) => {
      out[`section${index + 1}Title`] = title;
      out[`section${index + 1}Body`] = body.join('\n');
    });
    json.pages[page] = out;
  }
  fs.writeFileSync(file, `${JSON.stringify(json, null, 2)}\n`, 'utf8');
  console.log(locale, 'ok');
}
