import labels from '~/data/labels.json';
import { LABELS } from './format';
import { SideList, type ListProps } from './side-list';

/** The fields and usages that the labels name, each with the number of headwords that have it. */
export function LabelList(props: ListProps) {
  return (
    <SideList
      title="Labels"
      rows={labels.map(({ slug, name, headwords, startsGroup }) => ({
        address: LABELS + slug,
        name,
        end: headwords,
        startsGroup,
      }))}
      {...props}
    />
  );
}
