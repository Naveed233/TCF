import type { ReactElement } from 'react';
import { Path, Svg } from 'react-native-svg';

import { colors } from '@/lib/theme';

import { ICON_DATA, type IconName } from './icon-data';

export type IconProps = {
  size?: number;
  color?: string;
  /** Phosphor duotone: a faded fill behind the outline. */
  duotone?: boolean;
  /** Colour of the duotone fill. Defaults to `color` at 20 % opacity. */
  accent?: string;
};

export type IconComponent = (props: IconProps) => ReactElement;

function make(name: IconName): IconComponent {
  const data = ICON_DATA[name];
  function Icon({ size = 24, color = colors.text, duotone, accent }: IconProps) {
    const duo = duotone && 'duotone' in data ? data.duotone : null;
    const solid = duo ? duo.solid : data.regular;
    return (
      <Svg width={size} height={size} viewBox="0 0 256 256" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {duo?.faded.map((d) => <Path key={d} d={d} fill={accent ?? color} opacity={accent ? 1 : 0.2} />)}
        {solid.map((d) => <Path key={d} d={d} fill={color} />)}
      </Svg>
    );
  }
  Icon.displayName = `Icon(${name})`;
  return Icon;
}

// Phosphor Icons (MIT), https://phosphoricons.com. Names follow Phosphor.
export const ArrowCounterClockwise = make('arrow-counter-clockwise');
export const ArrowRight = make('arrow-right');
export const ArrowSquareOut = make('arrow-square-out');
export const BookOpen = make('book-open');
export const Books = make('books');
export const CaretDown = make('caret-down');
export const CaretRight = make('caret-right');
export const ChartLineUp = make('chart-line-up');
export const ChatsCircle = make('chats-circle');
export const Check = make('check');
export const CheckCircle = make('check-circle');
export const DiceFive = make('dice-five');
export const Eraser = make('eraser');
export const Eye = make('eye');
export const EyeSlash = make('eye-slash');
export const FlagCheckered = make('flag-checkered');
export const GearSix = make('gear-six');
export const GraduationCap = make('graduation-cap');
export const HandsPraying = make('hands-praying');
export const Headphones = make('headphones');
export const House = make('house');
export const ListPlus = make('list-plus');
export const MagnifyingGlass = make('magnifying-glass');
export const Microphone = make('microphone');
export const PaperPlaneRight = make('paper-plane-right');
export const Pause = make('pause');
export const PenNib = make('pen-nib');
export const PersonSimpleWalk = make('person-simple-walk');
export const Play = make('play');
export const Plus = make('plus');
export const Record = make('record');
export const Scroll = make('scroll');
export const Sparkle = make('sparkle');
export const SpeakerHigh = make('speaker-high');
export const SpeakerSlash = make('speaker-slash');
export const Star = make('star');
export const StarFill = make('star-fill');
export const Stop = make('stop');
export const Timer = make('timer');
export const Translate = make('translate');
export const Trash = make('trash');
export const WarningCircle = make('warning-circle');
export const X = make('x');
