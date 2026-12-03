/**
 * Comment lines for the downloadable template (Stage 10). They start with `;;`
 * and are skipped by the parser, so the file explains itself without breaking
 * the import. Pure, so the tests and the download route build the same file.
 */

const INSTRUCTIONS: Record<'uz' | 'ru' | 'en', string> = {
  uz: [
    ';; TopImkon CSV şablonu — ; bilan boşlanğan qatorlar importda ötkazib yuboriladi.',
    ';; Bir qator = bitta e’lon. Röyxatlarni (education_levels, fields_of_study) | bilan ajrating.',
    ';; deadline_type: fixed (sana kerak), rolling, yearly_recurring, unknown.',
    ';; Sana formati: YYYY-MM-DD. is_remote: true yoki false.',
    ';; Kamida bitta sarlavha kerak: title_uz, title_ru yoki title_en.',
    ';; Import qilingan e’lonlar doim qoralama boladi.',
  ].join('\r\n'),
  ru: [
    ';; Шаблон CSV TopImkon — строки, начинающиеся с ;, пропускаются при импорте.',
    ';; Одна строка = одно объявление. Списки (education_levels, fields_of_study) разделяйте |.',
    ';; deadline_type: fixed (нужна дата), rolling, yearly_recurring, unknown.',
    ';; Формат даты: ГГГГ-ММ-ДД. is_remote: true или false.',
    ';; Нужен хотя бы один заголовок: title_uz, title_ru или title_en.',
    ';; Импортированные объявления всегда становятся черновиками.',
  ].join('\r\n'),
  en: [
    ';; TopImkon CSV template — lines starting with ; are skipped on import.',
    ';; One row = one listing. Separate the lists (education_levels, fields_of_study) with |.',
    ';; deadline_type: fixed (needs a date), rolling, yearly_recurring, unknown.',
    ';; Date format: YYYY-MM-DD. is_remote: true or false.',
    ';; At least one title is required: title_uz, title_ru or title_en.',
    ';; Imported listings are always drafts.',
  ].join('\r\n'),
};

export function buildInstructions(locale: 'uz' | 'ru' | 'en'): string {
  return INSTRUCTIONS[locale];
}
