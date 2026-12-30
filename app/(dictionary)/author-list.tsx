import authors from '~/data/authors.json';
import { AUTHORS } from './format';
import { SelectionList, type ListProps } from './side-list';

/** The authors whom the entries quote by their last names, each with the number of their quotations. */
export function AuthorList(props: ListProps) {
  return (
    <SelectionList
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
          count: quotations,
          startsGroup,
        };
      })}
      {...props}
    />
  );
}
