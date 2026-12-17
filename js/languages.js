/**
 * 120 accurate translations of "I LOVE YOU" across world languages,
 * using native scripts and Unicode characters.
 * Plus a high-resolution WebGL/Canvas texture atlas generator (11x11 grid in 2048x2048).
 */
(function (global) {
  'use strict';

  const LOVE_LANGUAGES = [
    { lang: 'English', text: 'I LOVE YOU' },
    { lang: 'Hindi', text: 'मैं तुमसे प्यार करता हूँ' },
    { lang: 'Spanish', text: 'Te amo' },
    { lang: 'French', text: "Je t'aime" },
    { lang: 'German', text: 'Ich liebe dich' },
    { lang: 'Italian', text: 'Ti amo' },
    { lang: 'Portuguese', text: 'Eu te amo' },
    { lang: 'Russian', text: 'Я тебя люблю' },
    { lang: 'Japanese', text: '愛してる' },
    { lang: 'Korean', text: '사랑해' },
    { lang: 'Mandarin Chinese', text: '我爱你' },
    { lang: 'Cantonese', text: '我愛你' },
    { lang: 'Arabic', text: 'أحبك' },
    { lang: 'Bengali', text: 'আমি তোমায় ভালোবাসি' },
    { lang: 'Punjabi', text: 'ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ' },
    { lang: 'Marathi', text: 'मी तुझ्यावर प्रेम करतो' },
    { lang: 'Gujarati', text: 'હું તને પ્રેમ કરું છું' },
    { lang: 'Tamil', text: 'நான் உன்னை காதலிக்கிறேன்' },
    { lang: 'Telugu', text: 'నేను నిన్ను ప్రేమిస్తున్నాను' },
    { lang: 'Kannada', text: 'ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ' },
    { lang: 'Malayalam', text: 'ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു' },
    { lang: 'Urdu', text: 'میں تم سے پیار کرتا ہوں' },
    { lang: 'Odia', text: 'ମୁଁ ତୁମକୁ ଭଲପାଏ' },
    { lang: 'Assamese', text: 'মই তোমাক ভাল পাওঁ' },
    { lang: 'Nepali', text: 'म तिमीलाई माया गर्छु' },
    { lang: 'Sanskrit', text: 'अहं त्वां स्निह्यामि' },
    { lang: 'Sinhala', text: 'මම ඔයාට ආදරෙයි' },
    { lang: 'Turkish', text: 'Seni seviyorum' },
    { lang: 'Persian', text: 'دوستت دارم' },
    { lang: 'Dutch', text: 'Ik hou van jou' },
    { lang: 'Greek', text: "Σ' αγαπώ" },
    { lang: 'Polish', text: 'Kocham cię' },
    { lang: 'Ukrainian', text: 'Я тебе кохаю' },
    { lang: 'Czech', text: 'Miluji tě' },
    { lang: 'Slovak', text: 'Ľúbim ťa' },
    { lang: 'Romanian', text: 'Te iubesc' },
    { lang: 'Hungarian', text: 'Szeretlek' },
    { lang: 'Swedish', text: 'Jag älskar dig' },
    { lang: 'Norwegian', text: 'Jeg elsker deg' },
    { lang: 'Danish', text: 'Jeg elsker dig' },
    { lang: 'Finnish', text: 'Rakastan sinua' },
    { lang: 'Icelandic', text: 'Ég elska þig' },
    { lang: 'Irish', text: 'Tá grá agam duit' },
    { lang: 'Scottish Gaelic', text: 'Tha gaol agam ort' },
    { lang: 'Welsh', text: "Rwy'n dy garu di" },
    { lang: 'Catalan', text: "T'estimo" },
    { lang: 'Galician', text: 'Quérote' },
    { lang: 'Basque', text: 'Maite zaitut' },
    { lang: 'Croatian', text: 'Volim te' },
    { lang: 'Serbian', text: 'Волим те' },
    { lang: 'Bosnian', text: 'Volim te' },
    { lang: 'Slovenian', text: 'Ljubim te' },
    { lang: 'Bulgarian', text: 'Обичам те' },
    { lang: 'Macedonian', text: 'Те сакам' },
    { lang: 'Albanian', text: 'Të dua' },
    { lang: 'Lithuanian', text: 'Aš tave myliu' },
    { lang: 'Latvian', text: 'Es tevi mīlu' },
    { lang: 'Estonian', text: 'Ma armastan sind' },
    { lang: 'Belarusian', text: 'Я цябе кахаю' },
    { lang: 'Georgian', text: 'მიყვარხარ' },
    { lang: 'Armenian', text: 'Ես քեզ սիրում եմ' },
    { lang: 'Hebrew', text: 'אני אוהב אותך' },
    { lang: 'Maltese', text: 'Inħobbok' },
    { lang: 'Azerbaijani', text: 'Mən səni sevirəm' },
    { lang: 'Kazakh', text: 'Мен сені жақсы көремін' },
    { lang: 'Uzbek', text: 'Men seni sevaman' },
    { lang: 'Kyrgyz', text: 'Мен сени сүйөм' },
    { lang: 'Turkmen', text: 'Men seni söýýärin' },
    { lang: 'Tajik', text: 'Ман туро дӯст медорам' },
    { lang: 'Mongolian', text: 'Би чамд хайртай' },
    { lang: 'Thai', text: 'ฉันรักเธอ' },
    { lang: 'Vietnamese', text: 'Anh yêu em' },
    { lang: 'Indonesian', text: 'Aku cinta kamu' },
    { lang: 'Malay', text: 'Saya cinta padamu' },
    { lang: 'Filipino', text: 'Mahal kita' },
    { lang: 'Cebuano', text: 'Gihigugma tika' },
    { lang: 'Ilocano', text: 'Ay-ayatenka' },
    { lang: 'Javanese', text: 'Aku tresna marang kowe' },
    { lang: 'Sundanese', text: 'Abdi bogoh ka anjeun' },
    { lang: 'Burmese', text: 'ချစ်တယ်' },
    { lang: 'Khmer', text: 'បងស្រលាញ់អូន' },
    { lang: 'Lao', text: 'ຂ້ອຍຮັກເຈົ້າ' },
    { lang: 'Swahili', text: 'Nakupenda' },
    { lang: 'Zulu', text: 'Ngiyakuthanda' },
    { lang: 'Xhosa', text: 'Ndiyakuthanda' },
    { lang: 'Afrikaans', text: 'Ek het jou lief' },
    { lang: 'Yoruba', text: 'Mo nifẹ rẹ' },
    { lang: 'Igbo', text: "A hụrụ m gị n'anya" },
    { lang: 'Hausa', text: 'Ina son ki' },
    { lang: 'Amharic', text: 'እወድሻለሁ' },
    { lang: 'Somali', text: 'Waan ku jeclahay' },
    { lang: 'Malagasy', text: 'Tiako ianao' },
    { lang: 'Shona', text: 'Ndinokuda' },
    { lang: 'Chichewa', text: 'Ndimakukonda' },
    { lang: 'Kinyarwanda', text: 'Ndagukunda' },
    { lang: 'Luganda', text: 'Nkwagala' },
    { lang: 'Sesotho', text: 'Ke a o rata' },
    { lang: 'Tswana', text: 'Ke a go rata' },
    { lang: 'Hawaiian', text: 'Aloha wau iā ʻoe' },
    { lang: 'Māori', text: 'Aroha ahau ki a koe' },
    { lang: 'Samoan', text: 'Ou te alofa ia te oe' },
    { lang: 'Tongan', text: 'Oku ou ofa atu' },
    { lang: 'Fijian', text: 'Au domoni iko' },
    { lang: 'Tahitian', text: 'Ua here au ia oe' },
    { lang: 'Quechua', text: 'Kuyayki' },
    { lang: 'Guaraní', text: 'Rohayhu' },
    { lang: 'Nahuatl', text: 'Nimitztlazohtla' },
    { lang: 'Navajo', text: 'Ayóóʼánííníshní' },
    { lang: 'Greenlandic', text: 'Asavakkit' },
    { lang: 'Yiddish', text: 'איך האָב דיך ליב' },
    { lang: 'Esperanto', text: 'Mi amas vin' },
    { lang: 'Latin', text: 'Te amo' },
    { lang: 'Luxembourgish', text: 'Ech hunn dech gär' },
    { lang: 'Corsican', text: 'Ti tengu caru' },
    { lang: 'Occitan', text: "T'aimi" },
    { lang: 'Breton', text: 'Da garout a ran' },
    { lang: 'Faroese', text: 'Eg elski teg' },
    { lang: 'Frisian', text: 'Ik hâld fan dy' },
    { lang: 'Konkani', text: 'हांव तुजेर मोग करतां' },
    { lang: 'Maithili', text: 'हम अहाँ सँ प्रेम करैत छी' }
  ];

  /**
   * Build a 2048x2048 texture atlas containing an 11x11 grid (121 slots, 120 used).
   * Each cell is ~186x186px square so WebGL gl_PointCoord renders text without aspect distortion.
   */
  function createLoveTextAtlas() {
    const atlasSize = 2048;
    const gridCols = 11;
    const gridRows = 11;
    const cellSize = atlasSize / gridCols; // ~186.18px

    const canvas = document.createElement('canvas');
    canvas.width = atlasSize;
    canvas.height = atlasSize;
    const ctx = canvas.getContext('2d');

    ctx.clearRect(0, 0, atlasSize, atlasSize);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const maxTextWidth = cellSize * 0.88;
    const fontFamily = '"Segoe UI", "Noto Sans", "Apple Color Emoji", "PingFang SC", "Hiragino Sans", "Malgun Gothic", system-ui, sans-serif';

    for (let i = 0; i < LOVE_LANGUAGES.length; i++) {
      const col = i % gridCols;
      const row = Math.floor(i / gridCols);
      const cx = (col + 0.5) * cellSize;
      const cy = (row + 0.5) * cellSize;
      const phrase = LOVE_LANGUAGES[i].text;

      // Dynamically fit font size so every translation sits comfortably inside the square cell
      let fontSize = 36;
      ctx.font = `600 ${fontSize}px ${fontFamily}`;
      let measured = ctx.measureText(phrase).width;
      while (measured > maxTextWidth && fontSize > 13) {
        fontSize -= 1;
        ctx.font = `600 ${fontSize}px ${fontFamily}`;
        measured = ctx.measureText(phrase).width;
      }

      // Soft luminous outer halo in white (tinted in shader per particle)
      ctx.save();
      ctx.shadowColor = 'rgba(255, 255, 255, 0.78)';
      ctx.shadowBlur = 10;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.98)';
      ctx.fillText(phrase, cx, cy);
      // Second crisp pass for razor-sharp core
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.fillText(phrase, cx, cy);
      ctx.restore();
    }

    return {
      canvas: canvas,
      gridCols: gridCols,
      gridRows: gridRows,
      cellSize: cellSize,
      atlasSize: atlasSize,
      count: LOVE_LANGUAGES.length
    };
  }

  global.BloomLanguages = {
    LANGUAGES: LOVE_LANGUAGES,
    createLoveTextAtlas: createLoveTextAtlas
  };
})(window);
