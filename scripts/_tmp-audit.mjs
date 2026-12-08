/**
 * Crawls the live site and flags UX problems: placeholder text, empty legal
 * pages, missing emails, HTTP errors, and pages that render almost no text.
 */
const pages = ['uz', 'uz/about', 'uz/privacy', 'uz/terms', 'uz/contact', 'uz/explore', 'uz/auth/login', 'uz/auth/signup', 'uz/auth/reset', 'ru/contact', 'en/privacy'];

for (const p of pages) {
  const res = await fetch(`https://topimkon.uz/${p}`);
  const html = await res.text();
  const text = html.replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  const about = /Bu sahifa keyingi|This page will be|Эта страница будет/i.test(text);
  console.log(JSON.stringify({ p, status: res.status, textLen: text.length, about, mailto: html.includes('mailto:'), front: text.slice(30, 130) }));
}
