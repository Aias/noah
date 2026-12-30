import subjects from '~/data/subjects.json';
import { SideList, type ListProps } from './side-list';

/** The subjects of the gallery, each with the number of its pictures. */
export function SubjectList({ current, ...props }: ListProps) {
  const [first] = subjects;
  const { slug } = subjects.find(({ slug }) => `${current}/`.startsWith(`${slug}/`)) ?? first;
  return (
    <SideList
      title="Subjects"
      current={slug}
      rows={subjects.map(({ slug, name, pictures, startsGroup }) => ({
        address: slug,
        name,
        end: pictures,
        startsGroup,
      }))}
      {...props}
    />
  );
}
