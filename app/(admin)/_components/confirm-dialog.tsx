"use client";

import { useEffect, useState } from "react";
import { usePresence } from "@/components/shared/motion";
import { AdminIcon } from "./admin-icon";

export interface ConfirmRequest {
    title: string;
    description: string;
    confirmLabel: string;
    danger?: boolean;
    /** Asks for a reason that goes into the audit log. */
    reason?: "required" | "optional";
    onConfirm: (reason: string) => Promise<void> | void;
}

export function ConfirmDialog({ request, onClose }: { request: ConfirmRequest | null; onClose: () => void }) {
    const { mounted, status } = usePresence(Boolean(request));
    const [shown, setShown] = useState(request);
    const [working, setWorking] = useState(false);
    const [reason, setReason] = useState("");

    if (request && request !== shown) {
        setShown(request);
        setReason("");
    }

    useEffect(() => {
        if (!request) return;

        function handleKey(event: KeyboardEvent) {
            if (event.key === "Escape") onClose();
        }

        window.addEventListener("keydown", handleKey);
        return () => window.removeEventListener("keydown", handleKey);
    }, [request, onClose]);

    if (!mounted || !shown) return null;

    const reasonMissing = shown.reason === "required" && reason.trim().length < 3;

    async function confirm() {
        if (!shown || reasonMissing) return;
        setWorking(true);
        try {
            await shown.onConfirm(reason.trim());
            onClose();
        } finally {
            setWorking(false);
        }
    }

    return (
        <div className="ad-modal-layer">
            <button aria-label="Cancel" className="sv-backdrop" data-state={status} onClick={onClose} />
            <div className="ad-modal sv-pop" data-state={status} role="alertdialog" aria-modal="true" aria-labelledby="ad-confirm-title">
                <span className={`ad-modal-icon ${shown.danger ? "is-danger" : ""}`}>
                    <AdminIcon name={shown.danger ? "warning" : "shield"} size={20} />
                </span>
                <h2 id="ad-confirm-title">{shown.title}</h2>
                <p>{shown.description}</p>
                {shown.reason && (
                    <label className="ad-reason">
                        <span>Reason{shown.reason === "optional" && " (optional)"}</span>
                        <textarea
                            autoFocus
                            maxLength={500}
                            rows={3}
                            placeholder="This is saved in the audit log."
                            value={reason}
                            onChange={(event) => setReason(event.target.value)}
                        />
                    </label>
                )}
                <footer>
                    <button className="ad-btn" autoFocus={!shown.reason} disabled={working} onClick={onClose}>Cancel</button>
                    <button className={`ad-btn ${shown.danger ? "ad-btn-danger" : "ad-btn-primary"}`} disabled={working || reasonMissing} onClick={() => void confirm()}>
                        {working ? "Working..." : shown.confirmLabel}
                    </button>
                </footer>
            </div>
        </div>
    );
}
