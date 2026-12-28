import authors from '~/data/authors.json';
import { AUTHORS, hrefOf } from './format';
import { SideList } from './side-list';

/** The authors whom the entries quote by their last names, each with the number of their quotations. */
export function AuthorList({
  current,
  isOpen,
  onOpen,
}: {
  current: string;
  isOpen: boolean;
  onOpen: () => void;
}) {
  return (
    <SideList
      title="Authors"
      nearest={current}
      isOver
      isOpen={isOpen}
      rows={authors.map(({ slug, filed, quotations, startsGroup }) => {
        const [first] = filed.split(',');
        return {
          key: slug,
          startsGroup,
          content: (
            <>
              <a
                href={hrefOf(AUTHORS + slug)}
                aria-current={slug === current || undefined}
                onClick={onOpen}
              >
                <span>{first}</span>
                {filed.slice(first.length)}
              </a>
              <span>{quotations.toLocaleString('en')}</span>
            </>
          ),
        };
      })}
    />
  );
}
