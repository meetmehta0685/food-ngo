import {
  ArrowRightIcon,
  BuildingsIcon,
  HandHeartIcon,
  TruckIcon,
} from "@phosphor-icons/react/dist/ssr"
import Image from "next/image"

import { ButtonLink } from "@/components/button-link"
import { KolamRoute } from "@/components/kolam/kolam-route"

const rescueRoute = [
  { label: "Surplus reported", detail: "Kitchen, home or event" },
  { label: "Nearest NGOs alerted", detail: "Up to three at a time" },
  { label: "First NGO claims it", detail: "One owner, no overlap" },
  { label: "Volunteer carries it", detail: "Live location for the NGO" },
  { label: "Handover verified", detail: "Pickup code and receipt" },
]

const workflow = [
  { label: "Report", detail: "Say what is available, where it is, and how long it stays safe." },
  { label: "Match", detail: "Nearby NGOs see the request, and the first to accept owns the rescue." },
  { label: "Deliver", detail: "A volunteer collects it with a one-time code and the NGO confirms receipt." },
]

const roles = [
  {
    icon: HandHeartIcon,
    title: "Donors",
    description: "Report safe surplus from a home, kitchen, event, hotel or catering operation.",
    action: "Report surplus",
    href: "/donor/new",
  },
  {
    icon: BuildingsIcon,
    title: "NGO partners",
    description: "See nearby requests, accept the ones you can use, and coordinate the last mile.",
    action: "Join as an NGO",
    href: "/sign-up",
  },
  {
    icon: TruckIcon,
    title: "Volunteers",
    description: "Take time-sensitive rescue offers near you and carry the food to the NGO.",
    action: "Join as a volunteer",
    href: "/sign-up",
  },
]

export default function LandingPage() {
  return (
    <>
      <section className="kolam-ground">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 pt-10 pb-16 sm:px-8 sm:pt-16 sm:pb-24 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16 lg:pb-28">
          <div className="flex max-w-2xl flex-col gap-7">
            <h1 className="text-[2.9rem] leading-[0.95] tracking-[-0.03em] sm:text-7xl lg:text-[5.75rem]">
              Put good food back in motion.
            </h1>
            <p className="text-threshold-muted max-w-xl text-lg leading-relaxed sm:text-xl">
              Food Rescue Network connects surplus food with nearby NGOs and volunteer drivers
              while the pickup window is still open.
            </p>
            <div className="flex flex-wrap gap-3">
              <ButtonLink href="/donor/new" size="lg">
                Report surplus food
                <ArrowRightIcon />
              </ButtonLink>
              <ButtonLink
                href="/sign-up"
                variant="outline"
                size="lg"
                className="border-threshold-foreground/60 text-threshold-foreground hover:bg-threshold-foreground hover:text-threshold"
              >
                Join the network
              </ButtonLink>
            </div>
          </div>
          <KolamRoute
            variant="hero"
            stages={rescueRoute}
            current={rescueRoute.length}
            label="How one rescue travels from donor to NGO"
          />
        </div>
      </section>

      <section id="how-it-works" className="scroll-mt-8 border-b">
        <div className="mx-auto flex max-w-7xl flex-col gap-14 px-4 py-20 sm:px-8 sm:py-28">
          <div className="grid gap-12 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-20">
            <h2 className="text-4xl sm:text-5xl">One clear handoff, from surplus to delivery.</h2>
            <KolamRoute
              variant="list"
              stages={workflow}
              current={workflow.length}
              label="The three stages of every rescue"
            />
          </div>
          <Image
            src="/intro/food-donation.jpg"
            alt="Volunteers stacking boxes of packed meals in a courtyard"
            width={1216}
            height={521}
            className="aspect-[16/9] w-full rounded-lg object-cover sm:aspect-[21/9]"
            sizes="(max-width: 1280px) 100vw, 1216px"
          />
        </div>
      </section>

      <section id="roles" className="scroll-mt-8">
        <div className="mx-auto max-w-7xl px-4 py-20 sm:px-8 sm:py-28">
          <h2 className="max-w-2xl text-4xl sm:text-5xl">Everyone sees the next useful step.</h2>
          <ul className="mt-12 border-t">
            {roles.map(({ icon: Icon, title, description, action, href }) => (
              <li
                key={title}
                className="grid gap-5 border-b py-8 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto] sm:items-center sm:gap-10"
              >
                <h3 className="flex items-center gap-3 text-3xl">
                  <Icon className="text-primary size-6 shrink-0" weight="bold" />
                  {title}
                </h3>
                <p className="text-muted-foreground max-w-xl leading-relaxed sm:text-lg">
                  {description}
                </p>
                <ButtonLink href={href} variant="outline" className="w-fit sm:min-w-48">
                  {action}
                  <ArrowRightIcon />
                </ButtonLink>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  )
}
