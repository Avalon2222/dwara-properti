import { Estates, Stats } from "@/components/home/Estates";
import { Explorer } from "@/components/home/Explorer";
import { Hero } from "@/components/home/Hero";
import { Interiors } from "@/components/home/Interiors";
import { Kpr } from "@/components/home/Kpr";
import { Faq, Process, Voices } from "@/components/home/Process";
import { Survey } from "@/components/home/Survey";
import { TourLembayung, TourSagara } from "@/components/home/Tours";

export default function Home() {
  return (
    <>
      <Hero />
      <Stats />
      <Estates />
      <Explorer />
      <TourSagara />
      <Interiors />
      <TourLembayung />
      <Kpr />
      <Process />
      <Survey />
      <Voices />
      <Faq />
    </>
  );
}
