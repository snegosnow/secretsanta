export interface SseMessage {
  event?: string;
  data: string;
}

/**
 * Разбирает поток text/event-stream на сообщения. Поддерживает CRLF,
 * многострочные data и комментарии.
 */
export async function* parseSse(stream: ReadableStream<Uint8Array>): AsyncGenerator<SseMessage> {
  const decoder = new TextDecoderStream() as unknown as ReadableWritablePair<string, Uint8Array>;
  const reader = stream.pipeThrough(decoder).getReader();
  let buffer = "";
  let event: string | undefined;
  let data: string[] = [];

  const flush = (): SseMessage | null => {
    if (data.length === 0) {
      event = undefined;
      return null;
    }
    const message: SseMessage = { event, data: data.join("\n") };
    event = undefined;
    data = [];
    return message;
  };

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += value;
      let newline: number;
      while ((newline = buffer.search(/\r?\n/)) !== -1) {
        const line = buffer.slice(0, newline);
        buffer = buffer.slice(buffer[newline] === "\r" ? newline + 2 : newline + 1);
        if (line === "") {
          const message = flush();
          if (message) yield message;
        } else if (line.startsWith(":")) {
          continue;
        } else {
          const colon = line.indexOf(":");
          const field = colon === -1 ? line : line.slice(0, colon);
          let val = colon === -1 ? "" : line.slice(colon + 1);
          if (val.startsWith(" ")) val = val.slice(1);
          if (field === "data") data.push(val);
          else if (field === "event") event = val;
        }
      }
    }
    if (buffer.length > 0 && buffer.startsWith("data:")) {
      data.push(buffer.slice(5).trimStart());
    }
    const last = flush();
    if (last) yield last;
  } finally {
    reader.releaseLock();
  }
}

/** Кодирует событие для отправки клиенту. */
export function encodeSse(event: string, payload: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
}
