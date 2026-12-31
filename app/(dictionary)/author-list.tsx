import { AUTHORS } from './format';
import { readAuthors, useEdition } from './purist';
import { SideList, type ListProps } from './side-list';

/** The authors whom the entries quote by their last names, each with the number of their quotations. */
export function AuthorList(props: ListProps) {
  const authors = useEdition(readAuthors);
  if (!authors) return null;
  return (
    <SideList
      title="Authors"
      rows={authors.map(({ slug, filed, quotations, startsGroup }) => {
        const [first] = filed.split(',');
        return {
          address: AUTHORS + slug,
          name: (
            <>
              <span>{first}</span>
              {filed.slice(first.length)}
            </>
          ),
          end: quotations,
          startsGroup,
        };
      })}
      {...props}
    />
  );
}
