export function getGreetingMessage(name) {
  const today = new Date();
  const isIndependenceDay =
    today.getDate() === 15 && today.getMonth() === 7; // Month is zero-based (7 = August)

  if (isIndependenceDay) {
    return "Happy Independence Day 🇮🇳";
  }

  const currentHour = today.getHours();
  const greetings = [
    { range: [0, 12], message: "Good morning" },
    { range: [12, 18], message: "Good afternoon" },
    { range: [18, 24], message: "Good evening" },
  ];

  const baseMessage =
    greetings.find(
      (g) => currentHour >= g.range[0] && currentHour < g.range[1]
    )?.message || "Hello";

  const firstName = name?.trim() ? name.split(" ")[0] : "";
  return firstName ? `${baseMessage}, ${firstName}!` : `${baseMessage}!`;
}
