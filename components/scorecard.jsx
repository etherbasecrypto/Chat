"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  Search,
  Download,
  Plus,
  Trash2,
  Edit3,
  Shield,
  Target,
} from "lucide-react";

/**
 * SMC Swing Scorecard Web App
 * Built for 1–2 swing trades/week on major FX pairs
 * Model: HTF bias → External liquidity sweep → 1H CHoCH (close) → POI entry
 * Includes: A+ gate (pass/fail), weighted scoring (24 max), weekly patience bonus,
 * rule-break cost, journaling, localStorage persistence, CSV export.
 */

const STORAGE_KEY = "smc_swing_scorecard_v1";

// Helper functions
const uid = () =>
  Math.random().toString(16).slice(2) + Date.now().toString(16);

const todayISO = () => {
  const d = new Date();
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

function startOfWeekISO(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

function inSameWeek(aISO, weekStartISO) {
  const a = new Date(aISO + "T00:00:00");
  const ws = new Date(weekStartISO + "T00:00:00");
  const we = new Date(ws);
  we.setDate(we.getDate() + 7);
  return a >= ws && a < we;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

const defaultSettings = {
  id: uid(),
  name: "SMC Swing (Majors)",
  minRR: 3,
  maxWeeklyTrades: 2,
  weeklyMaxRiskPct: 2,
};

const defaultState = {
  settings: defaultSettings,
  trades: [],
  weekStartISO: startOfWeekISO(new Date()),
  weeklyPatienceBonus: 0,
  weeklyPatienceNote: "",
};

// Main App Component
export default function App() {
  const [state, setState] = useState(defaultState);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && parsed.settings && Array.isArray(parsed.trades)) {
          setState({ ...defaultState, ...parsed });
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  return (
    <div className="container mx-auto p-4 max-w-6xl">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-6 w-6" />
            SMC Swing Scorecard
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-2xl font-bold mb-2">
                Smart Money Concepts Trading Scorecard
              </h2>
              <p className="text-muted-foreground">
                Track your swing trades with precision
              </p>
            </div>

            <Separator />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Settings</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div>
                      <Label>Strategy</Label>
                      <p className="text-sm text-muted-foreground">
                        {state.settings.name}
                      </p>
                    </div>
                    <div>
                      <Label>Min R:R</Label>
                      <p className="text-sm text-muted-foreground">
                        {state.settings.minRR}:1
                      </p>
                    </div>
                    <div>
                      <Label>Max Weekly Trades</Label>
                      <p className="text-sm text-muted-foreground">
                        {state.settings.maxWeeklyTrades}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Week Stats</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div>
                      <Label>Week Start</Label>
                      <p className="text-sm text-muted-foreground">
                        {state.weekStartISO}
                      </p>
                    </div>
                    <div>
                      <Label>Trades This Week</Label>
                      <p className="text-sm text-muted-foreground">
                        {state.trades.filter((t) =>
                          inSameWeek(t.dateISO, state.weekStartISO)
                        ).length}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-sm">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <Button className="w-full" variant="outline">
                      <Plus className="mr-2 h-4 w-4" />
                      New Trade
                    </Button>
                    <Button className="w-full" variant="outline">
                      <Download className="mr-2 h-4 w-4" />
                      Export CSV
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Trades</CardTitle>
              </CardHeader>
              <CardContent>
                {state.trades.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No trades yet. Click &quot;New Trade&quot; to get started.
                  </div>
                ) : (
                  <div className="space-y-2">
                    {state.trades.map((trade) => (
                      <div
                        key={trade.id}
                        className="border rounded-lg p-4 hover:bg-accent/50 transition-colors"
                      >
                        <div className="flex justify-between items-center">
                          <div>
                            <p className="font-medium">{trade.pair || "Trade"}</p>
                            <p className="text-sm text-muted-foreground">
                              {trade.dateISO}
                            </p>
                          </div>
                          <Badge>{trade.direction || "Long"}</Badge>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
