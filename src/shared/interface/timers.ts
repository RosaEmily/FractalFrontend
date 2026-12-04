export type DebouncedFunction<T extends (...args: never[]) => unknown> = {
    (...args: Parameters<T>): void;
    cancel(): void;
    pending(): boolean;
    flush(): void;
};
