import subjects from '~/data/subjects.json';
import { hrefOf } from './format';
import { SideList } from './side-list';

/** The subjects of the gallery, each with the number of its pictures. */
export function SubjectList({
  current,
  isOpen,
  onOpen,
}: {
  current: string;
  isOpen: boolean;
  onOpen: () => void;
}) {
  const [first] = subjects;
  const { slug: nearest } =
    subjects.find(({ slug }) => `${current}/`.startsWith(`${slug}/`)) ?? first;
  return (
    <SideList
      title="Subjects"
      nearest={nearest}
      isOver
      isOpen={isOpen}
      rows={subjects.map(({ slug, name, pictures, startsGroup }) => ({
        key: slug,
        startsGroup,
        content: (
          <>
            <a href={hrefOf(slug)} aria-current={slug === nearest || undefined} onClick={onOpen}>
              {name}
            </a>
            <i className="not-italic">{pictures}</i>
          </>
        ),
      }))}
    />
  );
}
