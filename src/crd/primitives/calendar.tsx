import { Chevron, DayPicker } from '@daypicker/react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type * as React from 'react';
import { cn } from '@/crd/lib/utils';
import { buttonVariants } from '@/crd/primitives/button';

function Calendar({
  className,
  classNames,
  components,
  showOutsideDays = true,
  ...props
}: React.ComponentProps<typeof DayPicker>) {
  const navButton = cn(
    buttonVariants({ variant: 'outline' }),
    'size-7 bg-transparent p-0 opacity-50 hover:opacity-100'
  );

  return (
    <DayPicker
      showOutsideDays={showOutsideDays}
      className={cn('relative p-3', className)}
      classNames={{
        months: 'flex flex-col sm:flex-row gap-2',
        month: 'flex flex-col gap-4',
        month_caption: 'flex justify-center items-center h-7 w-full',
        caption_label: 'text-body-emphasis',
        nav: 'absolute top-3 left-3 right-3 flex items-center justify-between',
        button_previous: navButton,
        button_next: navButton,
        month_grid: 'w-full border-collapse',
        weekdays: 'flex',
        weekday: 'text-muted-foreground rounded-md w-8 font-normal text-[0.8rem]',
        week: 'flex w-full mt-2',
        day: 'relative p-0 text-center text-control focus-within:z-20',
        day_button: cn(buttonVariants({ variant: 'ghost' }), 'size-8 p-0 font-normal'),
        range_start: 'rounded-l-md',
        range_end: 'rounded-r-md',
        selected: cn(
          'bg-primary [&>button]:text-primary-foreground [&>button:hover]:bg-primary [&>button:focus]:bg-primary',
          props.mode !== 'range' && 'rounded-md'
        ),
        today: '[&>button]:font-semibold [&>button]:bg-accent [&>button]:text-accent-foreground',
        outside: 'text-muted-foreground',
        disabled: 'text-muted-foreground opacity-50',
        range_middle: 'bg-accent [&>button]:text-accent-foreground',
        hidden: 'invisible',
        ...classNames,
      }}
      components={{
        Chevron: ({ className: iconClassName, orientation, ...iconProps }) =>
          orientation === 'left' ? (
            <ChevronLeft className={cn('size-4', iconClassName)} />
          ) : orientation === 'right' ? (
            <ChevronRight className={cn('size-4', iconClassName)} />
          ) : (
            <Chevron className={iconClassName} orientation={orientation} {...iconProps} />
          ),
        ...components,
      }}
      {...props}
    />
  );
}

export { Calendar };
