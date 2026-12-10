'use client';

import { useParams } from "next/navigation";
import { Certificates } from "@/utils/Certificates";
import { CheckCircle2 } from "lucide-react";
import { AlertTriangle } from "lucide-react";
import { XCircle } from "lucide-react";
import { Download } from "lucide-react";
import { ArrowRight } from "lucide-react";
import Link from "next/link";

export default function VerifyPage() {
  const params = useParams();
  const certificateId = params?.certificateId;

  const certificate = Certificates.find(
    (cert) => cert.certificateId === certificateId
  );

  // Invalid Certificate
  if (!certificate) {
    return (
      <div className="min-h-screen bg-secondary flex items-center justify-center p-6">
        <div className="fade-up max-w-md w-full">
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
            <div className="h-[3px] bg-destructive opacity-50" />
            <div className="p-10 text-center space-y-5 sf">
              <div className="w-14 h-14 rounded-full bg-secondary border border-border flex items-center justify-center mx-auto">
                <XCircle className="h-7 w-7 text-muted-foreground" strokeWidth={1.5} />
              </div>
              <div>
                <h1 className="cf text-4xl font-light text-foreground tracking-wide">Not Found</h1>
                <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mt-2">Invalid Certificate ID</p>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                No certificate with this ID exists in our records.
              </p>
              <div className="bg-secondary rounded-xl px-5 py-3 border border-border inline-block">
                <p className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground mb-1">Searched ID</p>
                <p className="font-mono text-sm text-foreground">{params.certificateId}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Revoked Certificate
  if (!certificate.valid) {
    return (
      <div className="min-h-screen bg-secondary flex items-center justify-center p-6">
        <div className="fade-up max-w-md w-full">
          <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
            <div className="h-[3px] bg-destructive opacity-50" />
            <div className="p-10 text-center space-y-5 sf">
              <div className="w-14 h-14 rounded-full bg-secondary border border-border flex items-center justify-center mx-auto">
                <AlertTriangle className="h-7 w-7 text-muted-foreground" strokeWidth={1.5} />
              </div>
              <div>
                <h1 className="cf text-4xl font-light text-foreground tracking-wide">Revoked</h1>
                <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mt-2">Certificate Revoked</p>
              </div>
              <p className="text-sm text-muted-foreground leading-relaxed">
                This certificate has been revoked and is no longer valid.
              </p>
              <div className="space-y-2 text-left max-w-xs mx-auto pt-2">
                {[["Holder", certificate.internName], ["Role", certificate.role], ["ID", certificate.certificateId]].map(([l, v]) => (
                  <div key={l} className="flex justify-between items-center py-2.5 border-b border-border last:border-0">
                    <span className="text-[11px] uppercase tracking-[0.12em] text-muted-foreground">{l}</span>
                    <span className="text-sm text-foreground font-medium">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Valid Certificate — simple verified message + download CTA
  return (
    <div className="min-h-screen bg-secondary flex items-center justify-center p-6">

      <div className="fade-up max-w-lg w-full">
        <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
          {/* Top accent */}
          <div className="h-[3px] shimmer" />

          <div className="p-10 sf">
            {/* Verified badge */}
            <div className="flex justify-center mb-8">
              <div className="relative">
                <div className="w-20 h-20 rounded-full border border-border bg-secondary flex items-center justify-center shadow-inner">
                  <CheckCircle2 className="h-9 w-9" style={{color: 'hsl(var(--primary))'}} strokeWidth={1.5} />
                </div>
                <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-card border border-border flex items-center justify-center">
                  <div className="w-2 h-2 rounded-full pulse-dot" style={{background:'hsl(var(--primary))'}} />
                </div>
              </div>
            </div>

            {/* Status */}
            <div className="text-center mb-8">
              <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-2">Status</p>
              <h1 className="cf text-5xl font-light text-foreground tracking-wide mb-1">Verified</h1>
              <p className="text-xs text-muted-foreground">This certificate is authentic and valid</p>
            </div>

            {/* Certificate details */}
            <div className="bg-secondary rounded-xl border border-border p-5 space-y-3 mb-6">
              <div className="flex justify-between items-center">
                <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Certificate Holder</span>
                <span className="cf text-lg font-medium text-foreground">{certificate.internName}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Role</span>
                <span className="text-sm text-foreground font-medium">{certificate.internshipRole}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Issue Date</span>
                <span className="text-sm text-foreground">{certificate.issueDate}</span>
              </div>
              <div className="h-px bg-border" />
              <div className="flex justify-between items-center">
                <span className="text-[10px] uppercase tracking-[0.15em] text-muted-foreground">Certificate ID</span>
                <span className="font-mono text-xs text-foreground">{certificate.certificateId}</span>
              </div>
            </div>
          </div>

          {/* Bottom accent */}
          <div className="h-[3px] shimmer" />
        </div>
      </div>
    </div>
  );
}