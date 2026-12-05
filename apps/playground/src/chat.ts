import "@prastavna/anga/web";

/** The playground resolves the package source through a Vite alias, so keep
 * the demo's view of the element local rather than importing built types. */
type ChatScroller = HTMLElement & {
  autoScroll: boolean;
  busy: boolean;
  scrollToEnd(): void;
  scrollToMessage(messageId: string): boolean;
  updateComplete: Promise<unknown>;
};

type ChatComposer = HTMLElement & {
  status: string;
  updateComplete: Promise<unknown>;
};

const scroller = document.querySelector<ChatScroller>("#scroller")!;
const composer = document.querySelector<ChatComposer>("#composer")!;
const sendButton = document.querySelector<HTMLButtonElement>("#send")!;
const prependButton = document.querySelector<HTMLButtonElement>("#prepend")!;
const jumpButton = document.querySelector<HTMLButtonElement>("#jump")!;
const autoToggle = document.querySelector<HTMLInputElement>("#auto")!;
const state = document.querySelector<HTMLOutputElement>("#state")!;

function makeItem(
  messageId: string,
  role: "user" | "assistant",
  text: string,
  anchor = false,
): HTMLElement {
  const item = document.createElement("anga-message-item");
  item.setAttribute("message-id", messageId);
  if (anchor) item.setAttribute("scroll-anchor", "");

  const message = document.createElement("anga-message");
  message.setAttribute("align", role === "user" ? "end" : "start");
  message.setAttribute("name", role === "user" ? "You" : "Agent");
  message.setAttribute("time", "now");

  const bubble = document.createElement("anga-bubble");
  bubble.setAttribute("variant", role === "user" ? "solid" : "muted");
  bubble.setAttribute("align", role === "user" ? "end" : "start");

  const paragraph = document.createElement("p");
  paragraph.textContent = text;
  bubble.append(paragraph);
  message.append(bubble);
  item.append(message);
  return item;
}

const reply = [
  "Here is the longer reply the scroller should follow while it streams. ",
  "The point of the anchor is that the turn starts near the top of the viewport, ",
  "so the reader sees the question and the beginning of the answer at the same time. ",
  "Once the answer fills the screen, live-edge following takes over and keeps the ",
  "new text in view. Scrolling up or selecting text releases that follow state; ",
  "the jump control brings the reader back to the latest reply.",
].join("");

let sequence = 0;
let earlier = 0;
let stream = 0;

function send(text = ""): void {
  if (scroller.dataset.streaming === "true") return;

  sequence += 1;
  const user = makeItem(
    `u-${sequence + 10}`,
    "user",
    text || `Question ${sequence}: what should we measure next?`,
    true,
  );
  const assistant = makeItem(`a-${sequence + 10}`, "assistant", "");
  const paragraph = assistant.querySelector("p")!;

  scroller.append(user, assistant);
  scroller.busy = true;
  scroller.dataset.streaming = "true";
  composer.status = "streaming";

  const token = (stream += 1);
  let index = 0;
  const step = (): void => {
    if (token !== stream) return;

    index = Math.min(reply.length, index + 8);
    paragraph.textContent = reply.slice(0, index);

    if (index < reply.length) {
      requestAnimationFrame(step);
      return;
    }

    scroller.busy = false;
    scroller.dataset.streaming = "false";
    composer.status = "idle";
  };

  requestAnimationFrame(step);
}

function stop(): void {
  if (scroller.dataset.streaming !== "true") return;
  stream += 1;
  scroller.busy = false;
  scroller.dataset.streaming = "false";
  composer.status = "idle";
}

function prepend(): void {
  earlier += 1;
  const fragment = document.createDocumentFragment();

  for (let index = 0; index < 4; index += 1) {
    const role = index % 2 === 0 ? "user" : "assistant";
    fragment.append(
      makeItem(
        `old-${earlier}-${index}`,
        role,
        `Earlier message ${index + 1} loaded from history. It sits above the reader's current position.`,
        role === "user",
      ),
    );
  }

  scroller.prepend(fragment);
  scroller.dataset.prependCount = String(earlier);
}

sendButton.addEventListener("click", () => send());
prependButton.addEventListener("click", prepend);
jumpButton.addEventListener("click", () => scroller.scrollToEnd());
autoToggle.addEventListener("change", () => {
  scroller.autoScroll = autoToggle.checked;
});

composer.addEventListener("submit", (event) => {
  const { text } = (event as unknown as CustomEvent<{ text: string }>).detail;
  send(text || "What should we measure next?");
});
composer.addEventListener("stop", stop);

scroller.addEventListener("scroll-state", (event) => {
  const { start, end } = (event as CustomEvent<{ start: boolean; end: boolean }>).detail;
  state.textContent = `start ${start} · end ${end}`;
});

scroller.addEventListener("visibility-change", (event) => {
  const { currentAnchorId, visibleMessageIds } = (
    event as CustomEvent<{ currentAnchorId: string | null; visibleMessageIds: string[] }>
  ).detail;
  scroller.dataset.currentAnchor = currentAnchorId ?? "";
  scroller.dataset.visibleIds = visibleMessageIds.join(",");
});

// Expose the elements for the browser suite; the demo itself does not need them.
(window as unknown as { __chat: { scroller: ChatScroller; composer: ChatComposer } }).__chat = {
  scroller,
  composer,
};
