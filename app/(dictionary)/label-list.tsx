import labels from '~/data/labels.json';
import { LABELS } from './format';
import { SelectionList, type ListProps } from './side-list';

/** The fields and usages that the labels name, each with the number of headwords that have it. */
export function LabelList(props: ListProps) {
  return (
    <SelectionList
      title="Labels"
      rows={labels.map(({ slug, name, headwords, startsGroup }) => ({
        address: LABELS + slug,
        name: <span>{name}</span>,
        count: headwords,
        startsGroup,
      }))}
      {...props}
    />
  );
}
