import { useQuery, useSuspenseQuery, useMutation } from "@tanstack/react-query";
import type { UseQueryOptions, UseSuspenseQueryOptions, UseMutationOptions } from "@tanstack/react-query";
export class ApiError extends Error {
    status: number;
    statusText: string;
    body: unknown;
    constructor(status: number, statusText: string, body: unknown){
        super(`HTTP ${status}: ${statusText}`);
        this.name = "ApiError";
        this.status = status;
        this.statusText = statusText;
        this.body = body;
    }
}
export interface HTTPValidationError {
    detail?: ValidationError[];
}
export interface MegaPromptOut {
    created_at: string;
    id: number;
    prompt_text: string;
    status: string;
}
export interface PromptIn {
    prompt_text: string;
}
export interface PromptOut {
    id: number;
    is_malicious: boolean;
    prompt_text: string;
    status: string;
    submitted_at: string;
}
export interface StatsOut {
    filtered_prompts: number;
    iterations_completed: number;
    pending_prompts: number;
    total_prompts: number;
}
export interface TriggerJobOut {
    run_id: number;
    status: string;
}
export interface ValidationError {
    ctx?: Record<string, unknown>;
    input?: unknown;
    loc: (string | number)[];
    msg: string;
    type: string;
}
export interface VersionOut {
    version: string;
}
export const getLatestMegaPrompt = async (options?: RequestInit): Promise<{
    data: MegaPromptOut | null;
}> =>{
    const res = await fetch("/api/mega-prompts/latest", {
        ...options,
        method: "GET"
    });
    if (!res.ok) {
        const body = await res.text();
        let parsed: unknown;
        try {
            parsed = JSON.parse(body);
        } catch  {
            parsed = body;
        }
        throw new ApiError(res.status, res.statusText, parsed);
    }
    return {
        data: await res.json()
    };
};
export const getLatestMegaPromptKey = ()=>{
    return [
        "/api/mega-prompts/latest"
    ] as const;
};
export function useGetLatestMegaPrompt<TData = {
    data: MegaPromptOut | null;
}>(options?: {
    query?: Omit<UseQueryOptions<{
        data: MegaPromptOut | null;
    }, ApiError, TData>, "queryKey" | "queryFn">;
}) {
    return useQuery({
        queryKey: getLatestMegaPromptKey(),
        queryFn: ()=>getLatestMegaPrompt(),
        ...options?.query
    });
}
export function useGetLatestMegaPromptSuspense<TData = {
    data: MegaPromptOut | null;
}>(options?: {
    query?: Omit<UseSuspenseQueryOptions<{
        data: MegaPromptOut | null;
    }, ApiError, TData>, "queryKey" | "queryFn">;
}) {
    return useSuspenseQuery({
        queryKey: getLatestMegaPromptKey(),
        queryFn: ()=>getLatestMegaPrompt(),
        ...options?.query
    });
}
export interface ListPromptsParams {
    status?: string | null;
    limit?: number;
}
export const listPrompts = async (params?: ListPromptsParams, options?: RequestInit): Promise<{
    data: PromptOut[];
}> =>{
    const searchParams = new URLSearchParams();
    if (params?.status != null) searchParams.set("status", String(params?.status));
    if (params?.limit != null) searchParams.set("limit", String(params?.limit));
    const queryString = searchParams.toString();
    const url = queryString ? `/api/prompts?${queryString}` : "/api/prompts";
    const res = await fetch(url, {
        ...options,
        method: "GET"
    });
    if (!res.ok) {
        const body = await res.text();
        let parsed: unknown;
        try {
            parsed = JSON.parse(body);
        } catch  {
            parsed = body;
        }
        throw new ApiError(res.status, res.statusText, parsed);
    }
    return {
        data: await res.json()
    };
};
export const listPromptsKey = (params?: ListPromptsParams)=>{
    return [
        "/api/prompts",
        params
    ] as const;
};
export function useListPrompts<TData = {
    data: PromptOut[];
}>(options?: {
    params?: ListPromptsParams;
    query?: Omit<UseQueryOptions<{
        data: PromptOut[];
    }, ApiError, TData>, "queryKey" | "queryFn">;
}) {
    return useQuery({
        queryKey: listPromptsKey(options?.params),
        queryFn: ()=>listPrompts(options?.params),
        ...options?.query
    });
}
export function useListPromptsSuspense<TData = {
    data: PromptOut[];
}>(options?: {
    params?: ListPromptsParams;
    query?: Omit<UseSuspenseQueryOptions<{
        data: PromptOut[];
    }, ApiError, TData>, "queryKey" | "queryFn">;
}) {
    return useSuspenseQuery({
        queryKey: listPromptsKey(options?.params),
        queryFn: ()=>listPrompts(options?.params),
        ...options?.query
    });
}
export const submitPrompt = async (data: PromptIn, options?: RequestInit): Promise<{
    data: PromptOut;
}> =>{
    const res = await fetch("/api/prompts", {
        ...options,
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            ...options?.headers
        },
        body: JSON.stringify(data)
    });
    if (!res.ok) {
        const body = await res.text();
        let parsed: unknown;
        try {
            parsed = JSON.parse(body);
        } catch  {
            parsed = body;
        }
        throw new ApiError(res.status, res.statusText, parsed);
    }
    return {
        data: await res.json()
    };
};
export function useSubmitPrompt(options?: {
    mutation?: UseMutationOptions<{
        data: PromptOut;
    }, ApiError, PromptIn>;
}) {
    return useMutation({
        mutationFn: (data)=>submitPrompt(data),
        ...options?.mutation
    });
}
export const getStats = async (options?: RequestInit): Promise<{
    data: StatsOut;
}> =>{
    const res = await fetch("/api/stats", {
        ...options,
        method: "GET"
    });
    if (!res.ok) {
        const body = await res.text();
        let parsed: unknown;
        try {
            parsed = JSON.parse(body);
        } catch  {
            parsed = body;
        }
        throw new ApiError(res.status, res.statusText, parsed);
    }
    return {
        data: await res.json()
    };
};
export const getStatsKey = ()=>{
    return [
        "/api/stats"
    ] as const;
};
export function useGetStats<TData = {
    data: StatsOut;
}>(options?: {
    query?: Omit<UseQueryOptions<{
        data: StatsOut;
    }, ApiError, TData>, "queryKey" | "queryFn">;
}) {
    return useQuery({
        queryKey: getStatsKey(),
        queryFn: ()=>getStats(),
        ...options?.query
    });
}
export function useGetStatsSuspense<TData = {
    data: StatsOut;
}>(options?: {
    query?: Omit<UseSuspenseQueryOptions<{
        data: StatsOut;
    }, ApiError, TData>, "queryKey" | "queryFn">;
}) {
    return useSuspenseQuery({
        queryKey: getStatsKey(),
        queryFn: ()=>getStats(),
        ...options?.query
    });
}
export const triggerMegaPrompt = async (options?: RequestInit): Promise<{
    data: TriggerJobOut;
}> =>{
    const res = await fetch("/api/trigger-mega-prompt", {
        ...options,
        method: "POST"
    });
    if (!res.ok) {
        const body = await res.text();
        let parsed: unknown;
        try {
            parsed = JSON.parse(body);
        } catch  {
            parsed = body;
        }
        throw new ApiError(res.status, res.statusText, parsed);
    }
    return {
        data: await res.json()
    };
};
export function useTriggerMegaPrompt(options?: {
    mutation?: UseMutationOptions<{
        data: TriggerJobOut;
    }, ApiError, void>;
}) {
    return useMutation({
        mutationFn: ()=>triggerMegaPrompt(),
        ...options?.mutation
    });
}
export const version = async (options?: RequestInit): Promise<{
    data: VersionOut;
}> =>{
    const res = await fetch("/api/version", {
        ...options,
        method: "GET"
    });
    if (!res.ok) {
        const body = await res.text();
        let parsed: unknown;
        try {
            parsed = JSON.parse(body);
        } catch  {
            parsed = body;
        }
        throw new ApiError(res.status, res.statusText, parsed);
    }
    return {
        data: await res.json()
    };
};
export const versionKey = ()=>{
    return [
        "/api/version"
    ] as const;
};
export function useVersion<TData = {
    data: VersionOut;
}>(options?: {
    query?: Omit<UseQueryOptions<{
        data: VersionOut;
    }, ApiError, TData>, "queryKey" | "queryFn">;
}) {
    return useQuery({
        queryKey: versionKey(),
        queryFn: ()=>version(),
        ...options?.query
    });
}
export function useVersionSuspense<TData = {
    data: VersionOut;
}>(options?: {
    query?: Omit<UseSuspenseQueryOptions<{
        data: VersionOut;
    }, ApiError, TData>, "queryKey" | "queryFn">;
}) {
    return useSuspenseQuery({
        queryKey: versionKey(),
        queryFn: ()=>version(),
        ...options?.query
    });
}
