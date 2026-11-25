import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { VoiceAnswer } from "@/components/VoiceAnswer";

afterEach(() => vi.unstubAllGlobals());

it("requests the microphone on click, returns an editable answer and aborts on exit", () => {
  let session: MockRecognition;
  class MockRecognition {
    lang = "";
    start = vi.fn();
    abort = vi.fn();
    onresult?: (event: { results: { transcript: string }[][] }) => void;
    constructor() { session = this; }
  }
  vi.stubGlobal("SpeechRecognition", MockRecognition);
  const answer = vi.fn();
  const submit = vi.fn();
  const view = render(<form onSubmit={submit}><VoiceAnswer letters={false} onAnswer={answer} /></form>);
  expect(session!).toBeUndefined();
  fireEvent.click(screen.getByRole("button", { name: "Answer by voice" }));
  expect(session!.lang).toBe("en-US");
  expect(session!.start).toHaveBeenCalledOnce();
  session!.onresult?.({ results: [[{ transcript: "zero eight eight" }]] });
  expect(answer).toHaveBeenCalledWith("088");
  expect(submit).not.toHaveBeenCalled();
  view.unmount();
  expect(session!.abort).toHaveBeenCalledOnce();
  session!.onresult?.({ results: [[{ transcript: "six" }]] });
  expect(answer).toHaveBeenCalledTimes(1);
});
