"use client";

import Link from "next/link";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, Navigation, Pagination } from "swiper/modules";
import { buttonVariants } from "@/components/ui/button";
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

const slides = [
  {
    title: "Your next great read is here",
    text: "Explore a shared shelf of fiction, science, history, and more — borrow a copy in just a few clicks.",
    className: "from-sky-950 via-sky-900 to-slate-900",
  },
  {
    title: "Add a book, grow the library",
    text: "Share a title you love, upload its cover, and decide how many copies other readers can borrow.",
    className: "from-emerald-950 via-emerald-900 to-slate-900",
  },
  {
    title: "Borrow, read, return",
    text: "Pick a return date when you borrow, then bring the book back so the next reader can enjoy it.",
    className: "from-amber-950 via-amber-900 to-slate-900",
  },
];

export default function HomeSlider() {
  return (
    <Swiper
      modules={[Navigation, Pagination, Autoplay]}
      navigation
      pagination={{ clickable: true }}
      autoplay={{ delay: 5000, disableOnInteraction: false }}
      loop
      className="h-72 w-full md:h-96"
    >
      {slides.map((slide) => (
        <SwiperSlide key={slide.title} className="bg-slate-900">
          <div
            className={`flex h-full w-full flex-col justify-center gap-4 bg-linear-to-r px-6 text-white md:px-16 ${slide.className}`}
          >
            <h2 className="max-w-2xl text-3xl font-bold tracking-tight md:text-5xl">
              {slide.title}
            </h2>
            <p className="max-w-xl text-sm leading-6 text-white/80 md:text-base">
              {slide.text}
            </p>
            <div>
              <Link href="/books" className={buttonVariants({ size: "lg" })}>
                Browse Books
              </Link>
            </div>
          </div>
        </SwiperSlide>
      ))}
    </Swiper>
  );
}
