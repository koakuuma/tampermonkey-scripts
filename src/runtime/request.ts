export function abortError()
{
  return new DOMException('操作已取消', 'AbortError');
}

/** 计时覆盖响应头和正文读取。即使自定义传输忽略 signal，也会及时结束等待。 */
export async function withTimeout<T>(
  timeout: number,
  parent: AbortSignal | null | undefined,
  run: (signal: AbortSignal) => Promise<T>,
): Promise<T>
{
  if (parent?.aborted) throw abortError();
  const controller = new AbortController();
  let rejectWait!: (reason: Error) => void;
  const stopped = new Promise<never>((_, reject) => { rejectWait = reject; });
  function stop(error: Error)
  {
    rejectWait(error);
    controller.abort();
  }
  const cancel = () => stop(abortError());
  parent?.addEventListener('abort', cancel, { once: true });
  const timer = window.setTimeout(() => stop(new DOMException('请求超时', 'TimeoutError')), timeout);
  try
  {
    return await Promise.race([stopped, run(controller.signal)]);
  }
  finally
  {
    window.clearTimeout(timer);
    parent?.removeEventListener('abort', cancel);
  }
}

export function request<T>(url: string, timeout: number, signal: AbortSignal | undefined, read: (response: Response) => Promise<T>)
{
  return withTimeout(timeout, signal, async child =>
  {
    const response = await fetch(url, { signal: child });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    return read(response);
  });
}

export interface BatchResult<T, R>
{
  item: T;
  value?: R;
  error?: string;
}

/** 有限并发，保持传入顺序。取消后不再分配任务，调用方可按原顺序列出未完成项。 */
export async function runBatch<T, R>(
  items: readonly T[], limit: number, signal: AbortSignal,
  task: (item: T, index: number) => Promise<R>,
  progress: (done: number, failed: number) => void,
)
{
  let cursor = 0, done = 0, failed = 0;
  const results: BatchResult<T, R>[] = items.map(item => ({ item, error: '未开始' }));
  async function worker()
  {
    while (!signal.aborted && cursor < items.length)
    {
      const index = cursor++;
      const item = items[index];
      try { results[index] = { item, value: await task(item, index) }; }
      catch (error)
      {
        failed++;
        results[index] = { item, error: error instanceof Error ? error.message : '下载失败' };
      }
      progress(++done, failed);
    }
  }
  await Promise.all(Array.from({ length: Math.min(Math.max(1, limit), items.length) }, worker));
  return results;
}
