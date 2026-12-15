
"use client";

import {
  forwardRef,
  useEffect,
  useRef,
  useState,
} from "react";

import dynamic from "next/dynamic";
import Image from "next/image";

const HTMLFlipBook = dynamic(
  () => import("react-pageflip"),
  { ssr: false }
);

type Props = {
  brochureUrl: string;
  propertyName: string;
};

type BookController = {
  pageFlip: () => {
    flipNext: () => void;
    flipPrev: () => void;
  };
};

type PageProps = {
  image: string;
  pageNumber: number;
};

const BookPage = forwardRef<HTMLDivElement, PageProps>(
  function BookPage({ image, pageNumber }, ref) {
    return (
      <div
        ref={ref}
        className="relative h-full w-full overflow-hidden bg-white shadow-inner"
      >
        <Image
          fill
          unoptimized
          src={image}
          alt={`Brochure page ${pageNumber}`}
          draggable={false}
          className="h-full w-full select-none object-contain"
        />

        <span className="absolute bottom-2 right-3 rounded bg-white/80 px-2 py-1 text-[10px] text-[#687085]">
          {pageNumber}
        </span>
      </div>
    );
  }
);

export default function BrochureFlipbook({
  brochureUrl,
  propertyName,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);

  const bookRef = useRef<BookController | null>(null);

  const [pages, setPages] = useState<string[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [zoom, setZoom] = useState(1);
  const [fullscreen, setFullscreen] = useState(false);

  const [bookWidth, setBookWidth] = useState(420);
  const [bookHeight, setBookHeight] = useState(594);
  const [portrait, setPortrait] = useState(false);

  useEffect(() => {
    const updateSize = () => {
      const mobile = window.innerWidth < 768;

      setPortrait(mobile);

      const width = mobile
        ? Math.min(window.innerWidth - 64, 420)
        : 420;

      setBookWidth(Math.max(180, width));
      setBookHeight(Math.round(Math.max(180, width) * 1.414));
    };

    updateSize();

    window.addEventListener("resize", updateSize);

    return () =>
      window.removeEventListener("resize", updateSize);
  }, []);

  useEffect(() => {
    let cancelled = false;
    let destroyPdf: (() => Promise<void>) | undefined;

    const objectUrls: string[] = [];

    async function loadBrochure() {
      setLoading(true);
      setError("");
      setPages([]);
      setProgress(0);
      setCurrentPage(0);
      setZoom(1);

      try {
        const pdfjs = await import("pdfjs-dist");

        if (cancelled) return;

        pdfjs.GlobalWorkerOptions.workerSrc =
          "/pdf.worker.min.mjs";

        const loadingTask = pdfjs.getDocument({
          url: brochureUrl,
        });

        destroyPdf = () => loadingTask.destroy();

        const pdf = await loadingTask.promise;

        if (cancelled) return;

        const renderedPages: string[] = [];

        for (
          let pageNumber = 1;
          pageNumber <= pdf.numPages;
          pageNumber++
        ) {
          if (cancelled) return;

          const page = await pdf.getPage(pageNumber);

          const originalViewport = page.getViewport({
            scale: 1,
          });

          const scale = Math.min(
            1.8,
            1800 / Math.max(
              originalViewport.width,
              originalViewport.height
            )
          );

          const viewport = page.getViewport({ scale });

          const canvas = document.createElement("canvas");

          const context = canvas.getContext("2d");

          if (!context) {
            throw new Error("Canvas is unavailable.");
          }

          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);

          await page.render({
            canvas,
            canvasContext: context,
            viewport,
          }).promise;

          const blob = await new Promise<Blob>(
            (resolve, reject) => {
              canvas.toBlob(
                (result) => {
                  if (result) resolve(result);
                  else reject(
                    new Error("Unable to render PDF page.")
                  );
                },
                "image/jpeg",
                0.9
              );
            }
          );

          canvas.width = 0;
          canvas.height = 0;

          page.cleanup();

          if (cancelled) return;

          const imageUrl = URL.createObjectURL(blob);

          objectUrls.push(imageUrl);
          renderedPages.push(imageUrl);

          setProgress(
            Math.round(
              (pageNumber / pdf.numPages) * 100
            )
          );
        }

        if (!cancelled) {
          setPages(renderedPages);
        }
      } catch (err) {
        if (!cancelled) {
          console.error("Brochure rendering failed:", err);

          setError(
            "Unable to load the brochure. Please try again or request assistance."
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    void loadBrochure();

    return () => {
      cancelled = true;

      objectUrls.forEach((url) =>
        URL.revokeObjectURL(url)
      );

      if (destroyPdf) {
        void destroyPdf().catch(() => {});
      }
    };
  }, [brochureUrl]);

  useEffect(() => {
    const updateFullscreen = () => {
      setFullscreen(
        document.fullscreenElement === containerRef.current
      );
    };

    document.addEventListener(
      "fullscreenchange",
      updateFullscreen
    );

    return () =>
      document.removeEventListener(
        "fullscreenchange",
        updateFullscreen
      );
  }, []);

  function nextPage() {
    bookRef.current?.pageFlip().flipNext();
  }

  function previousPage() {
    bookRef.current?.pageFlip().flipPrev();
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      setError("Fullscreen is unavailable on this browser.");
    }
  }

  const controlClass =
    "flex h-10 items-center justify-center rounded-lg border border-white/15 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-30";

  return (
    <div
      ref={containerRef}
      className="overflow-hidden rounded-2xl border border-[#E5DFD3] bg-[#1D1945] text-white"
    >
      {/* Header */}

      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-5 py-5 sm:px-7">

        <div>
          <p className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-[#F2D927]">
            RAON ESTATE
          </p>

          <h3 className="font-serif text-xl sm:text-2xl">
            {propertyName}
          </h3>

          <p className="mt-1 text-xs text-white/60">
            Interactive Project Brochure
          </p>
        </div>

        <button
          type="button"
          onClick={() => void toggleFullscreen()}
          className={controlClass}
        >
          {fullscreen ? "Exit Fullscreen" : "Fullscreen"}
        </button>

      </div>

      {/* Book viewing area */}

      <div
        className={`overflow-auto bg-[#E9E5DC] p-4 sm:p-8 ${
          fullscreen ? "h-[calc(100dvh-190px)]" : ""
        }`}
      >

        {loading && (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-5 text-[#1D1945]">

            <span className="h-12 w-12 animate-spin rounded-full border-4 border-[#1D1945]/15 border-t-[#087D23]" />

            <h4 className="font-serif text-2xl">
              Preparing Your Brochure
            </h4>

            <p className="text-sm text-[#687085]">
              Rendering brochure pages... {progress}%
            </p>

            <div className="h-2 w-56 overflow-hidden rounded-full bg-[#1D1945]/10">

              <div
                className="h-full rounded-full bg-[#087D23] transition-all duration-300"
                style={{ width: `${progress}%` }}
              />

            </div>

          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 p-5 text-center text-sm text-red-700"
          >
            {error}
          </div>
        )}

        {!loading && pages.length > 0 && (
          <div
            className="mx-auto"
            style={{
              width: "max-content",
              minWidth: "100%",
            }}
          >
            <div
              className="mx-auto"
              style={{
                width: bookWidth * (portrait ? 1 : 2) * zoom,
                height: bookHeight * zoom,
              }}
            >
              <HTMLFlipBook
                key={`${bookWidth}-${bookHeight}`}
                ref={(instance) => {
                  bookRef.current =
                    instance as unknown as BookController | null;
                }}
                width={Math.round(bookWidth * zoom)}
                height={Math.round(bookHeight * zoom)}
                size="fixed"
                minWidth={180}
                maxWidth={1000}
                minHeight={250}
                maxHeight={1500}
                drawShadow={true}
                flippingTime={850}
                usePortrait={true}
                startPage={currentPage}
                startZIndex={0}
                autoSize={true}
                maxShadowOpacity={0.35}
                showCover={true}
                mobileScrollSupport={true}
                clickEventForward={true}
                useMouseEvents={true}
                swipeDistance={30}
                showPageCorners={true}
                disableFlipByClick={false}
                className="mx-auto"
                style={{ margin: "0 auto" }}
                onFlip={(event) => {
                  setCurrentPage(Number(event.data));
                }}
              >
                {pages.map((image, index) => (
                  <BookPage
                    key={index}
                    image={image}
                    pageNumber={index + 1}
                  />
                ))}
              </HTMLFlipBook>
            </div>
          </div>
        )}

      </div>

      {/* Navigation controls */}

      {!loading && pages.length > 0 && (
        <div className="space-y-4 border-t border-white/10 px-4 py-5 sm:px-7">

          <div className="flex items-center justify-between gap-2">

            <button
              type="button"
              onClick={previousPage}
              disabled={currentPage === 0}
              className={controlClass}
            >
              ← Previous
            </button>

            <span className="text-center text-xs text-white/80 sm:text-sm">
              Page {currentPage + 1} of {pages.length}
            </span>

            <button
              type="button"
              onClick={nextPage}
              disabled={currentPage >= pages.length - 1}
              className={controlClass}
            >
              Next →
            </button>

          </div>

          <div className="flex items-center justify-center gap-3">

            <button
              type="button"
              aria-label="Zoom out"
              onClick={() =>
                setZoom((value) =>
                  Math.max(1, value - 0.25)
                )
              }
              disabled={zoom <= 1}
              className={controlClass}
            >
              −
            </button>

            <span className="min-w-16 text-center text-sm">
              {Math.round(zoom * 100)}%
            </span>

            <button
              type="button"
              aria-label="Zoom in"
              onClick={() =>
                setZoom((value) =>
                  Math.min(2, value + 0.25)
                )
              }
              disabled={zoom >= 2}
              className={controlClass}
            >
              +
            </button>

            <button
              type="button"
              onClick={() => setZoom(1)}
              className={controlClass}
            >
              Reset
            </button>

          </div>

          <p className="text-center text-xs text-white/50">
            Swipe or drag the page corners to turn pages.
          </p>

        </div>
      )}

      {/* Footer */}

      <div className="border-t border-white/10 px-5 py-4 text-center">

        <p className="font-serif text-sm font-bold tracking-widest">
          RAON ESTATE
        </p>

        <p className="mt-1 text-[9px] tracking-widest text-[#F2D927]">
          A DREAM HOME WITH US FOR YOU
        </p>

      </div>

    </div>
  );
}
