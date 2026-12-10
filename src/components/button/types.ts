import { ButtonHTMLAttributes, ReactNode } from 'react';

import Variant from './enums';

export type ButtonType = {
  /**
   * The content of the button as a ReactNode.
   */
  children: ReactNode;
  /**
   * (Optional) The variant of the button.
   */
  variant?: Variant;
  /**
   * (Optional) Custom class names to be added.
   */
  customClasses?: string;
} & ButtonHTMLAttributes<HTMLButtonElement>;
