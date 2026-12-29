import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

export const buttonVariants = cva(
  "focus-visible:ring-ring focus-visible:ring-offset-background inline-flex shrink-0 items-center justify-center rounded-md border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap transition-[background-color,border-color,color,transform] duration-200 outline-none select-none focus-visible:ring-2 focus-visible:ring-offset-2 active:translate-y-px disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/88",
        outline: "border-foreground/70 text-foreground hover:bg-foreground hover:text-background",
        ghost: "text-foreground/80 hover:bg-muted hover:text-foreground",
      },
      size: {
        default: "h-11 gap-2 px-4 sm:h-10",
        sm: "h-10 gap-1.5 px-3 sm:h-9 [&_svg]:size-3.5",
        lg: "h-12 gap-2 px-5 text-base [&_svg]:size-5",
        icon: "size-11 sm:size-10",
        "icon-sm": "size-10 sm:size-9 [&_svg]:size-3.5",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
)

export function Button({
  className,
  variant,
  size,
  ...props
}: Omit<ButtonPrimitive.Props, "className"> &
  VariantProps<typeof buttonVariants> & { className?: string }) {
  return (
    <ButtonPrimitive className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
}
