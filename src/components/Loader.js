import Image from "next/image";

export function DefaultAllLoadingSkeleton2() {
  return (
    <main className="flex my-12 h-auto items-center justify-center bg-transparent transition-all ease-in-out">
      <section className="flex flex-col items-center justify-center">
        <Image
          src="/icon.png"
          height={150}
          width={150}
          className="rounded-md animate-pulse"
          priority
          alt="SyncShore Logo"
        />
        <p className="desc text-sm text-muted-foreground">
          Loading... Please wait...
        </p>
      </section>
    </main>
  );
}

export default function DefaultAllLoadingSkeleton() {
  return (
    <main className="flex h-auto items-center justify-center bg-transparent transition-all ease-in-out min-h-screen pb-12 md:pb-20">
      <section className="flex flex-col items-center justify-center animate-pulse">
        <video
          autoPlay
          muted
          loop
          playsInline
          controls={false}
          poster="/icon.png"
          className="size-32 hover:size-36 sm:size-36 sm:hover:size-40 md:size-40 lg:size-44 xl:size-48 2xl:size-54 ease-in-out duration-200 rounded-md border shadow-sm"
        >
          <source src="/logos/animated-logo.mp4" type="video/mp4" />
          Your browser does not support the video tag.
        </video>
        <p className="mt-4 text-xs md:text-sm text-muted-foreground">
          Take a moment to blink!
        </p>
      </section>
    </main>
  );
}
