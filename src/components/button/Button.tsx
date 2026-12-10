import { ButtonType } from '@/components/button/types';
import { useBem } from '@/shared/hooks/useBem';

import Variant from './enums';

import './button.scss';

const Button = ({ children, type = 'button', variant = Variant.Glass, customClasses = '', ...rest }: ButtonType) => {
  const { bemClassName, bemClassNames } = useBem('button');

  return (
    <button
      type={type}
      className={bemClassNames([bemClassName(), bemClassName(null, variant), customClasses])}
      {...rest}>
      {children}
    </button>
  );
};

export default Button;
