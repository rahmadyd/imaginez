import { copy } from "@/lib/copy";

export function ImagineWordmark({
  variant = "compact",
}: {
  variant?: "home" | "compact" | "display" | "printer";
}) {
  const printer = variant === "printer";
  return (
    <svg
      viewBox="-10 0 656 140"
      className={printer ? undefined : "wordmark wordmark-" + variant}
      role={printer ? undefined : "img"}
      aria-label={printer ? undefined : copy.s0.title}
      aria-hidden={printer || undefined}
      x={printer ? 171 : undefined}
      y={printer ? 54 : undefined}
      width={printer ? 138 : undefined}
      height={printer ? 30 : undefined}
      fill="currentColor"
      fillRule="evenodd"
    >
      <g transform="translate(0 26) rotate(-6 27 45)">
        <path d="M7 1Q27 4 47 1C56 0 58 10 51 14Q42 18 42 27V65Q42 76 51 79C59 83 56 94 47 92Q27 89 7 92C-2 94-5 83 3 79Q12 76 12 65V27Q12 18 3 14C-4 10-2 0 7 1Z" />
      </g>
      <g transform="translate(62 39) rotate(-4 55 34)">
        <path d="M2 10Q11 4 24 2Q31 1 30 12C38-2 59-4 65 12C77-6 103-2 104 21L105 48Q105 54 110 57C116 63 111 69 102 68H83Q75 68 78 60Q83 52 80 26C79 13 67 14 67 28V49Q67 55 70 58Q76 69 64 68H46Q36 68 40 59Q45 51 42 26C41 13 30 14 30 28V49Q30 55 34 59Q38 68 28 68H6Q-5 68 1 58Q6 53 6 47V26Q6 21 2 19Q-4 14 2 10Z" />
      </g>
      <g transform="translate(178 33) rotate(-2 34 34)">
        <path d="M4 19C4 4 29-2 46 2Q63 6 63 26V48C63 56 74 51 69 61C65 70 47 73 41 61C26 77-1 69 0 50C0 32 21 27 38 28C38 10 30 6 25 18C19 33 4 29 4 19ZM38 38C23 37 21 58 32 57Q41 57 38 38Z" />
      </g>
      <g transform="translate(250 30)">
        <path d="M57 3C67-3 75 1 71 10Q67 17 67 28V65C67 92 45 103 21 99C-4 95-4 74 10 74C20 74 21 90 32 89C41 88 42 76 41 62C24 76 0 64 0 36C0 9 23-6 43 6Q48 9 57 3ZM26 31C26 60 42 66 42 39C42 7 26 5 26 31Z" />
      </g>
      <g transform="translate(325 33) rotate(2 18 34)">
        <path d="M4 10Q14 5 26 3Q33 2 33 10V47Q33 54 38 58Q45 68 34 68H6Q-4 68 2 58Q7 54 7 47V27Q7 23 3 20Q-4 14 4 10Z" />
        <path d="M18-27Q20-31 23-27L27-21L34-16Q37-14 34-11L27-7L23-1Q20 3 18-1L14-7L7-11Q4-14 7-16L14-21Z" />
      </g>
      <g transform="translate(369 37) rotate(4 35 34)">
        <path d="M2 10Q13 4 24 2Q31 1 30 12C43-7 69-2 69 22V47Q69 53 74 58Q80 68 69 68H46Q36 68 40 59Q45 51 43 27C42 12 30 14 30 28V48Q30 54 34 59Q39 68 28 68H5Q-5 68 1 58Q6 53 6 47V26Q6 21 2 19Q-4 14 2 10Z" />
      </g>
      <g transform="translate(448 43) rotate(6 31 34)">
        <path d="M3 35C3-10 66-10 65 24C65 34 53 37 30 44Q40 60 57 46C65 39 70 50 59 60C39 79 3 68 3 35ZM26 33Q41 30 40 22C38 7 21 6 26 33Z" />
      </g>
      <g transform="translate(546 29) rotate(8 45 45)">
        <path d="M12 1C33 7 64-1 78 2Q93 5 83 21L38 79C63 79 68 68 75 58C82 48 91 52 89 62L84 85Q82 96 72 93C49 88 21 98 6 93Q-5 89 4 76L49 16C29 16 24 21 15 33Q-1 50 1 29L5 9Q6 1 12 1Z" />
      </g>
    </svg>
  );
}
