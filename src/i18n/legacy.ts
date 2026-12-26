/**
 * Eski kayıtlar Türkçe adlarla saklanır; bu adlar çeviriye girmez, yalnızca eşleştirme içindir.
 * Hazır listeden çıkarılmış, ama daha önce eklenmiş kayıtlar tek dokunuşla işaretlenmeye devam eder.
 */
export const REMOVED_SKIP_AMOUNT_NAMES = ["6.30'da kalk", 'Zamanında uyan', 'Beş dakikalık günlük yaz'];

/**
 * Hazır alışkanlıkların kısaltılmadan önceki Türkçe adları. Türü ya da miktarı yazılmamış çok eski kayıtlar
 * bu adlarla tanınır; ekranda gösterilmez.
 */
export const OLD_PRESET_NAMES: Record<string, string> = {
  meditate: 'Meditasyon yap',
  exercise: 'Egzersiz yap',
  floss: 'Diş ipi kullan',
  'drink-more-water': 'Daha çok su iç',
  'daily-priorities': 'Günün önceliklerini belirle',
  'go-to-gym': 'Spor salonuna git',
  'three-good-things': 'Bugünle ilgili üç olumlu şey yaz',
  'take-vitamins': 'Vitamin al',
  stretch: 'Esneme yap',
  'cold-shower': 'Soğuk duş al',
  'push-ups': 'Şınav çek',
  yoga: 'Yoga yap',
  'practice-speaking': 'Yabancı dil konuşmayı öğren',
  'clean-15-minutes': '15 dakika temizlik yap',
  affirmations: 'Olumlama yap',
  'sleep-before-midnight': 'Gece yarısından önce uyu',
  'inbox-zero': 'E-posta kutusunu sıfırla',
  'slow-carb-diet': 'Yavaş karbonhidrat diyeti yap',
  'keep-in-touch': 'Arkadaşlarınla iletişimde kal',
  'write-to-do-list': 'Yapılacaklar listesi yaz',
  'walk-10000-steps': '10.000 adım at',
  'no-screens-late': "Saat 22'den sonra ekrana bakma",
  'quality-time-kids': 'Çocuklarınla kaliteli zaman geçir',
  'log-food': 'Yediklerini kaydet',
  'savor-life': 'Durup hayatın tadını çıkar',
  'call-parents': 'Anneni ya da babanı ara',
  'water-first-thing': 'Güne su içerek başla',
  'intermittent-fasting': 'Aralıklı oruç tut',
  'eat-fruits-vegetables': 'Daha çok sebze ve meyve ye',
  'tell-partner-love': 'Eşine onu sevdiğini söyle',
  'get-up-first-alarm': 'Alarm ilk çaldığında kalk',
  'sleep-8-hours': 'En az 8 saat uyu',
  declutter: 'Fazlalıklardan kurtul',
  duolingo: 'Duolingo çalış',
  'listen-more': 'Konuştuğundan çok dinle',
  'no-email-before-breakfast': 'Kahvaltıdan önce e-postaya bakma',
  'random-act-of-kindness': 'Karşılıksız bir iyilik yap',
  'time-outdoors': 'Açık havada zaman geçir',
  'pack-lunch': 'İşe öğle yemeği götür',
  'talk-to-stranger': 'En az bir yabancıyla konuş',
  'gratitude-journal': 'Şükran günlüğü tut',
  'listen-podcast': 'Podcast dinle',
  crunches: 'Mekik çek',
};
