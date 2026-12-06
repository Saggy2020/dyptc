import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99]',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-sm hover:bg-saffron-600',
        secondary: 'bg-secondary text-secondary-foreground shadow-sm hover:bg-navy-700',
        outline:
          'border-2 border-border bg-card text-foreground hover:bg-accent hover:text-accent-foreground',
        ghost: 'hover:bg-muted text-foreground',
        success: 'bg-success text-success-foreground shadow-sm hover:opacity-95',
        destructive: 'bg-destructive text-destructive-foreground shadow-sm hover:opacity-95',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'min-h-[46px] px-5 py-2.5',
        sm: 'min-h-[38px] rounded-lg px-3.5 text-xs',
        lg: 'min-h-[54px] rounded-xl px-6 py-3 text-base',
        icon: 'h-12 w-12',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
