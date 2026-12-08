import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';

/**
 * Shared renderer for the static legal / info pages (`/about`, `/privacy`,
 * `/terms`, `/contact`). Copy lives in the message files as
 * `sectionCount`, and `sectionNTitle` / `sectionNBodY` with one paragraph per
 * line, so every locale stays complete and the i18n checker stays happy.
 */
export async function InfoPage({
  namespace,
  children,
}: {
  namespace: string;
  children?: ReactNode;
}) {
  const t = await getTranslations(namespace);
  const count = Number(t('sectionCount'));
  const sections = Array.from({ length: count }, (_, index) => {
    const key = `section${index + 1}`;
    return {
      title: t(`${key}Title`),
      paragraphs: t(`${key}Body`).split('\n'),
    };
  });

  return (
    <div className="mx-auto w-full max-w-[760px] px-4 py-10 sm:px-6 lg:px-8 lg:py-16">
      <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl">
        {t('title')}
      </h1>
      <p className="mt-3 text-base leading-7 text-muted-foreground sm:text-lg">
        {t('description')}
      </p>

      {children}

      <div className="mt-8 flex flex-col gap-8">
        {sections.map((section) => (
          <section key={section.title} className="reveal">
            <h2 className="text-xl font-bold tracking-tight text-foreground">{section.title}</h2>
            <div className="mt-2 flex flex-col gap-2 text-base leading-7 text-muted-foreground">
              {section.paragraphs.map((paragraph, index) => (
                <p key={`${section.title}-${index}`}>{paragraph}</p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
