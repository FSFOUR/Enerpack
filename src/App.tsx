/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { LoginPage } from './components/LoginPage';
import { MasterStockCombiner } from './components/CuttingOptimizer/MasterStockCombiner';
import { 
  DemandForecastEngine, 
  exportForecastEngineToXLSX, 
  exportForecastEngineToPDF 
} from './components/ForecastEngine/DemandForecastEngine';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { generateJobCardsPdf } from './utils/pdfGenerator';
import { Toaster, toast } from 'sonner';
import { 
  LayoutDashboard, 
  Package, 
  Search, 
  LogIn, 
  LogOut as LogOutIcon, 
  Clock, 
  Bell, 
  History, 
  TrendingUp, 
  Calculator, 
  FileText, 
  Settings,
  User,
  ChevronRight,
  ChevronDown,
  Box,
  Layers,
  Plus,
  Minus,
  Edit2,
  Trash2,
  CheckCircle,
  FileSpreadsheet,
  Download,
  X,
  Menu,
  Save,
  Loader2,
  ClipboardList,
  Truck,
  Calendar,
  AlertTriangle,
  RotateCcw,
  Info,
  Maximize2,
  Maximize,
  Hash,
  Wand2,
  FilePlus,
  Eye,
  Printer,
  Trash,
  FileUp,
  ArrowUp,
  ArrowDown,
  BarChart2,
  Shield,
  Users,
  AlertCircle,
  Database,
  Activity,
  RefreshCw,
  ArrowLeft,
  Move,
  Check,
  Zap
} from 'lucide-react';
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import html2canvas from 'html2canvas';
import { 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  Timestamp,
  setDoc,
  getDocs,
  where,
  getDoc,
  runTransaction
} from 'firebase/firestore';
import { 
  getAuth, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged,
  signOut
} from 'firebase/auth';
import { db, auth, handleFirestoreError, OperationType } from './firebase';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean, errorInfo: string | null }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorInfo: null };
  }

  static getDerivedStateFromError(error: any) {
    return { hasError: true, errorInfo: error?.message || 'Unknown error' };
  }

  componentDidCatch(error: any, errorInfo: any) {
    console.error("ErrorBoundary caught an error", error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
          <div className="max-w-md w-full bg-white border border-rose-200 rounded-3xl p-8 text-center shadow-xl shadow-rose-500/5">
            <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4 font-bold text-2xl">!</div>
            <h2 className="text-xl font-black text-slate-900 mb-2">Application Error</h2>
            <p className="text-sm text-slate-600 mb-6">{this.state.errorInfo || 'An unexpected error occurred in the application.'}</p>
            <button 
              onClick={() => {
                localStorage.clear();
                window.location.reload();
              }} 
              className="w-full py-3.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-2xl shadow-lg shadow-blue-500/25 transition-all"
            >
              Reload & Clear Cache
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const sortSizes = (a: string, b: string) => {
  const parseSize = (s: string) => {
    if (typeof s !== 'string') return [0, 0];
    if (s.includes('*')) {
      return s.split('*').map(v => parseFloat(v) || 0);
    }
    return [parseFloat(s) || 0, 0];
  };
  const [a1, a2] = parseSize(a);
  const [b1, b2] = parseSize(b);
  if (a1 !== b1) return a1 - b1;
  return a2 - b2;
};

// --- Mock Data ---

const inventoryData: { title: string, subSections: { title: string, items: any[] }[] }[] = [
  {
    title: "280 GSM SECTION",
    subSections: [
      {
        title: "ALL SIZES",
        items: [
          {
            size: "47*64",
            gsm: "280",
            stock: 59,
            isLow: true
          },
          {
            size: "54",
            gsm: "280",
            stock: 1279,
            isLow: false,
            minQuantity: 500
          },
          {
            size: "54*73.5",
            gsm: "280",
            stock: 55,
            isLow: true
          },
          {
            size: "54*86",
            gsm: "280",
            stock: 157,
            isLow: true
          },
          {
            size: "55*80",
            gsm: "280",
            stock: 0,
            isLow: true
          },
          {
            size: "55*82",
            gsm: "280",
            stock: 0,
            isLow: true
          },
          {
            size: "56",
            gsm: "280",
            stock: 243,
            isLow: true,
            minQuantity: 500
          },
          {
            size: "56*68.5",
            gsm: "280",
            stock: 33,
            isLow: true
          },
          {
            size: "56*75",
            gsm: "280",
            stock: 39,
            isLow: true
          },
          {
            size: "56*86",
            gsm: "280",
            stock: 323,
            isLow: true
          },
          {
            size: "57*68.5",
            gsm: "280",
            stock: 125,
            isLow: true
          },
          {
            size: "57.5*76",
            gsm: "280",
            stock: 71,
            isLow: true
          },
          {
            size: "58",
            gsm: "280",
            stock: 1604,
            isLow: false,
            minQuantity: 500
          },
          {
            size: "58*78",
            gsm: "280",
            stock: 346,
            isLow: true
          },
          {
            size: "59",
            gsm: "280",
            stock: 442,
            isLow: true,
            minQuantity: 500
          },
          {
            size: "59*78",
            gsm: "280",
            stock: 71,
            isLow: true
          },
          {
            size: "59*87.5",
            gsm: "280",
            stock: 24,
            isLow: true
          },
          {
            size: "59*95",
            gsm: "280",
            stock: 142,
            isLow: true
          },
          {
            size: "60",
            gsm: "280",
            stock: 1351,
            isLow: false,
            minQuantity: 500
          },
          {
            size: "60*77.5",
            gsm: "280",
            stock: 44,
            isLow: true
          },
          {
            size: "61*83",
            gsm: "280",
            stock: 75,
            isLow: true
          },
          {
            size: "62*68",
            gsm: "280",
            stock: 135,
            isLow: true
          },
          {
            size: "63",
            gsm: "280",
            stock: 568,
            isLow: false,
            minQuantity: 500
          },
          {
            size: "63*75",
            gsm: "280",
            stock: 161,
            isLow: true
          },
          {
            size: "64*67",
            gsm: "280",
            stock: 44,
            isLow: true
          },
          {
            size: "65",
            gsm: "280",
            stock: 1453,
            isLow: false,
            minQuantity: 500
          },
          {
            size: "65*88.5",
            gsm: "280",
            stock: 66,
            isLow: true
          },
          {
            size: "67*75",
            gsm: "280",
            stock: 101,
            isLow: true
          },
          {
            size: "68",
            gsm: "280",
            stock: 984,
            isLow: false,
            minQuantity: 500
          },
          {
            size: "68*69",
            gsm: "280",
            stock: 132,
            isLow: true
          },
          {
            size: "68*91.5",
            gsm: "280",
            stock: 4,
            isLow: true
          },
          {
            size: "70",
            gsm: "280",
            stock: 714,
            isLow: false,
            minQuantity: 500
          },
          {
            size: "70*72",
            gsm: "280",
            stock: 13,
            isLow: true
          },
          {
            size: "70*76",
            gsm: "280",
            stock: 119,
            isLow: true
          },
          {
            size: "70*79",
            gsm: "280",
            stock: 80,
            isLow: true
          },
          {
            size: "72*91.5",
            gsm: "280",
            stock: 65,
            isLow: true
          },
          {
            size: "73",
            gsm: "280",
            stock: 941,
            isLow: false
          },
          {
            size: "73*81",
            gsm: "280",
            stock: 144,
            isLow: true
          },
          {
            size: "75*108.5",
            gsm: "280",
            stock: 16,
            isLow: true
          },
          {
            size: "76",
            gsm: "280",
            stock: 926,
            isLow: false
          },
          {
            size: "76*72",
            gsm: "280",
            stock: 240,
            isLow: true
          },
          {
            size: "76*111",
            gsm: "280",
            stock: 123,
            isLow: true
          },
          {
            size: "78",
            gsm: "280",
            stock: 0,
            isLow: true
          },
          {
            size: "78*70.5",
            gsm: "280",
            stock: 94,
            isLow: true
          },
          {
            size: "78*107",
            gsm: "280",
            stock: 19,
            isLow: true
          },
          {
            size: "80",
            gsm: "280",
            stock: 2029,
            isLow: false
          },
          {
            size: "82*111",
            gsm: "280",
            stock: 40,
            isLow: true
          },
          {
            size: "83",
            gsm: "280",
            stock: 1337,
            isLow: false
          },
          {
            size: "88*63",
            gsm: "280",
            stock: 72,
            isLow: true
          },
          {
            size: "90",
            gsm: "280",
            stock: 3384,
            isLow: false
          },
          {
            size: "90*66",
            gsm: "280",
            stock: 108,
            isLow: true
          },
          {
            size: "92*66",
            gsm: "280",
            stock: 96,
            isLow: true
          },
          {
            size: "93",
            gsm: "280",
            stock: 1262,
            isLow: false
          },
          {
            size: "94.5*80.3",
            gsm: "280",
            stock: 32,
            isLow: true
          },
          {
            size: "96",
            gsm: "280",
            stock: 1315,
            isLow: false
          },
          {
            size: "98",
            gsm: "280",
            stock: 1330,
            isLow: false
          },
          {
            size: "100",
            gsm: "280",
            stock: 1999,
            isLow: false
          },
          {
            size: "100*74",
            gsm: "280",
            stock: 20,
            isLow: true
          },
          {
            size: "104",
            gsm: "280",
            stock: 955,
            isLow: false
          },
          {
            size: "108",
            gsm: "280",
            stock: 1568,
            isLow: false
          },
          {
            size: "108*76",
            gsm: "280",
            stock: 103,
            isLow: true
          }
        ]
      }
    ]
  },
  {
    title: "250 & 230 GSM SECTION",
    subSections: [
      {
        title: "250 DOUBLE",
        items: [
          {
            size: "50*64.5",
            gsm: "250",
            stock: 255,
            isLow: true
          }
        ]
      },
      {
        title: "230 DOUBLE",
        items: [
          {
            size: "54*78",
            gsm: "230",
            stock: 55,
            isLow: true
          },
          {
            size: "55*80",
            gsm: "230",
            stock: 0,
            isLow: true
          },
          {
            size: "55*82",
            gsm: "230",
            stock: 0,
            isLow: true
          },
          {
            size: "59*91",
            gsm: "230",
            stock: 42,
            isLow: true
          },
          {
            size: "82*98",
            gsm: "230",
            stock: 42,
            isLow: true
          },
          {
            size: "86*110",
            gsm: "230",
            stock: 56,
            isLow: true
          },
          {
            size: "100*67",
            gsm: "230",
            stock: 42,
            isLow: true
          }
        ]
      }
    ]
  },
  {
    title: "200 GSM SECTION",
    subSections: [
      {
        title: "SINGLE SIZE",
        items: [
          {
            size: "65",
            gsm: "200",
            stock: 0,
            isLow: true
          },
          {
            size: "68",
            gsm: "200",
            stock: 1082,
            isLow: false
          },
          {
            size: "70",
            gsm: "200",
            stock: 0,
            isLow: true
          },
          {
            size: "73",
            gsm: "200",
            stock: 0,
            isLow: true
          },
          {
            size: "75",
            gsm: "200",
            stock: 0,
            isLow: true
          },
          {
            size: "80",
            gsm: "200",
            stock: 277,
            isLow: true
          },
          {
            size: "90",
            gsm: "200",
            stock: 45,
            isLow: true
          }
        ]
      },
      {
        title: "DOUBLE SIZE",
        items: [
          {
            size: "41*83",
            gsm: "200",
            stock: 0,
            isLow: true
          },
          {
            size: "42.5*57.5",
            gsm: "200",
            stock: 215,
            isLow: true
          },
          {
            size: "43*73",
            gsm: "200",
            stock: 283,
            isLow: true
          },
          {
            size: "44.5*64",
            gsm: "200",
            stock: 114,
            isLow: true
          },
          {
            size: "45*76.5",
            gsm: "200",
            stock: 62,
            isLow: true
          },
          {
            size: "46.5*90",
            gsm: "200",
            stock: 54,
            isLow: true
          },
          {
            size: "47*70.5",
            gsm: "200",
            stock: 0,
            isLow: true
          },
          {
            size: "50*72",
            gsm: "200",
            stock: 0,
            isLow: true
          },
          {
            size: "50*79",
            gsm: "200",
            stock: 976,
            isLow: false
          },
          {
            size: "50*81",
            gsm: "200",
            stock: 337,
            isLow: true
          },
          {
            size: "50*83",
            gsm: "200",
            stock: 48,
            isLow: true
          },
          {
            size: "50*89",
            gsm: "200",
            stock: 239,
            isLow: true
          },
          {
            size: "51*80",
            gsm: "200",
            stock: 174,
            isLow: true
          },
          {
            size: "52*68.5",
            gsm: "200",
            stock: 75,
            isLow: true
          },
          {
            size: "52*76.5",
            gsm: "200",
            stock: 145,
            isLow: true
          },
          {
            size: "53*83",
            gsm: "200",
            stock: 601,
            isLow: false
          },
          {
            size: "54*86",
            gsm: "200",
            stock: 524,
            isLow: false
          },
          {
            size: "55*80",
            gsm: "200",
            stock: 0,
            isLow: true
          },
          {
            size: "55*82",
            gsm: "200",
            stock: 0,
            isLow: true
          },
          {
            size: "56*82",
            gsm: "200",
            stock: 377,
            isLow: true
          },
          {
            size: "56*86",
            gsm: "200",
            stock: 671,
            isLow: false
          },
          {
            size: "57*85.5",
            gsm: "200",
            stock: 52,
            isLow: true
          },
          {
            size: "57*89",
            gsm: "200",
            stock: 7,
            isLow: true
          },
          {
            size: "57*90",
            gsm: "200",
            stock: 311,
            isLow: true
          },
          {
            size: "59*91",
            gsm: "200",
            stock: 657,
            isLow: false
          },
          {
            size: "59.5*93",
            gsm: "200",
            stock: 270,
            isLow: true
          },
          {
            size: "62.5*95",
            gsm: "200",
            stock: 276,
            isLow: true
          },
          {
            size: "63*64",
            gsm: "200",
            stock: 326,
            isLow: true
          },
          {
            size: "63.5*99",
            gsm: "200",
            stock: 436,
            isLow: true
          },
          {
            size: "65*101",
            gsm: "200",
            stock: 0,
            isLow: true
          },
          {
            size: "68*69",
            gsm: "200",
            stock: 133,
            isLow: true
          },
          {
            size: "72*48",
            gsm: "200",
            stock: 79,
            isLow: true
          },
          {
            size: "73*74",
            gsm: "200",
            stock: 50,
            isLow: true
          }
        ]
      }
    ]
  },
  {
    title: "140 GYT, 130 GSM SECTION",
    subSections: [
      {
        title: "140 GYT",
        items: [
          {
            size: "53",
            gsm: "140GYT",
            stock: 0,
            isLow: true
          },
          {
            size: "57",
            gsm: "140GYT",
            stock: 792,
            isLow: false
          },
          {
            size: "60",
            gsm: "140GYT",
            stock: 0,
            isLow: true
          },
          {
            size: "65",
            gsm: "140GYT",
            stock: 173,
            isLow: true
          },
          {
            size: "70",
            gsm: "140GYT",
            stock: 1016,
            isLow: false
          },
          {
            size: "73",
            gsm: "140GYT",
            stock: 0,
            isLow: true
          },
          {
            size: "77",
            gsm: "140GYT",
            stock: 1805,
            isLow: false
          },
          {
            size: "80",
            gsm: "140GYT",
            stock: 0,
            isLow: false
          },
          {
            size: "82",
            gsm: "140GYT",
            stock: 0,
            isLow: true
          },
          {
            size: "85",
            gsm: "140GYT",
            stock: 0,
            isLow: true
          },
          {
            size: "88",
            gsm: "140GYT",
            stock: 0,
            isLow: true
          },
          {
            size: "90",
            gsm: "140GYT",
            stock: 956,
            isLow: false
          },
          {
            size: "95",
            gsm: "140GYT",
            stock: 991,
            isLow: false
          },
          {
            size: "100",
            gsm: "140GYT",
            stock: 942,
            isLow: false
          },
          {
            size: "104",
            gsm: "140GYT",
            stock: 271,
            isLow: true
          },
          {
            size: "108",
            gsm: "140GYT",
            stock: 0,
            isLow: true
          }
        ]
      },
      {
        title: "130",
        items: [
          {
            size: "90",
            gsm: "130",
            stock: 99,
            isLow: true
          },
          {
            size: "100",
            gsm: "130",
            stock: 0,
            isLow: true
          },
          {
            size: "102",
            gsm: "130",
            stock: 0,
            isLow: true
          },
          {
            size: "106",
            gsm: "130",
            stock: 35,
            isLow: true
          },
          {
            size: "108",
            gsm: "130",
            stock: 0,
            isLow: true
          }
        ]
      }
    ]
  },
  {
    title: "150, 100 GSM SECTION",
    subSections: [
      {
        title: "150",
        items: [
          {
            size: "68",
            gsm: "150",
            stock: 387,
            isLow: true
          },
          {
            size: "84",
            gsm: "150",
            stock: 0,
            isLow: true
          },
          {
            size: "92",
            gsm: "150",
            stock: 140,
            isLow: true
          },
          {
            size: "104",
            gsm: "150",
            stock: 67,
            isLow: true
          },
          {
            size: "108",
            gsm: "150",
            stock: 85,
            isLow: true
          }
        ]
      },
      {
        title: "100",
        items: [
          {
            size: "60",
            gsm: "100",
            stock: 150,
            isLow: true
          },
          {
            size: "65",
            gsm: "100",
            stock: 100,
            isLow: false
          },
          {
            size: "66",
            gsm: "100",
            stock: 116,
            isLow: true
          },
          {
            size: "92",
            gsm: "100",
            stock: 396,
            isLow: true
          },
          {
            size: "100",
            gsm: "100",
            stock: 416,
            isLow: true
          },
          {
            size: "106",
            gsm: "100",
            stock: 227,
            isLow: true
          },
          {
            size: "108",
            gsm: "100",
            stock: 167,
            isLow: true
          }
        ]
      }
    ]
  }
];

// --- Components ---

const InventoryRow = ({ 
  item, 
  sectionTitle, 
  subTitle, 
  onIncrement, 
  onDecrement, 
  onEdit, 
  onDelete,
  isAdmin
}: { 
  item: any, 
  sectionTitle: string, 
  subTitle: string,
  onIncrement: (st: string, sbt: string, sz: string, gsm?: string, item?: any) => void,
  onDecrement: (st: string, sbt: string, sz: string, gsm?: string, item?: any) => void,
  onEdit: (st: string, sbt: string, item: any) => void,
  onDelete: (st: string, sbt: string, sz: string, gsm: string, id: string) => void,
  isAdmin: boolean
}) => (
  <>
    <td className={cn(
      "px-4 py-2 border-l border-r border-slate-400 text-center font-black text-[10px] lg:text-sm whitespace-nowrap",
      item.isLow && "bg-rose-50/50"
    )}>{item.size}</td>
    <td className={cn(
      "px-4 py-2 border-r border-slate-400 text-center text-slate-400 text-[10px] lg:text-sm whitespace-nowrap",
      item.isLow && "bg-rose-50/50"
    )}>{item.gsm}</td>
    <td className={cn(
      "px-4 py-2 border-r border-slate-400 text-center text-[10px] lg:text-sm font-bold whitespace-nowrap",
      item.isLow ? "text-rose-500 bg-rose-50/50" : "text-slate-900"
    )}>
      <div className="flex items-center justify-center gap-1">
        {item.stock} {item.isLow && <AlertCircle size={10} />}
      </div>
    </td>
    <td className={cn(
      "px-4 py-2 border-r border-slate-400 whitespace-nowrap",
      item.isLow && "bg-rose-50/50"
    )}>
      {isAdmin ? (
        <div className="flex items-center justify-center gap-1">
          <button 
            onClick={() => onIncrement(sectionTitle, subTitle, item.size, item.gsm, item)}
            className="p-1 border border-emerald-200 text-emerald-600 rounded hover:bg-emerald-50 cursor-pointer"
            title="Stock In (+)"
          >
            <Plus size={10} />
          </button>
          <button 
            onClick={() => onDecrement(sectionTitle, subTitle, item.size, item.gsm, item)}
            className="p-1 border border-rose-200 text-rose-600 rounded hover:bg-rose-50 cursor-pointer"
            title="Stock Out (-)"
          >
            <Minus size={10} />
          </button>
          <button 
            onClick={() => onEdit(sectionTitle, subTitle, item)}
            className="p-1 border border-blue-200 text-blue-600 rounded hover:bg-blue-50 cursor-pointer"
            title="Edit item"
          >
            <Edit2 size={10} />
          </button>
          <button 
            onClick={() => onDelete(sectionTitle, subTitle, item.size, item.gsm, item.id)}
            className="p-1 border border-slate-400 text-slate-400 rounded hover:bg-slate-50 cursor-pointer"
            title="Delete item"
          >
            <Trash2 size={10} />
          </button>
        </div>
      ) : (
        <div className="flex items-center justify-center">
          <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">READ ONLY</span>
        </div>
      )}
    </td>
  </>
);

const InventoryTableSection = ({ 
  section,
  onIncrement,
  onDecrement,
  onEdit,
  onDelete,
  canEdit
}: { 
  section: any,
  onIncrement: (st: string, sbt: string, sz: string, gsm?: string, item?: any) => void,
  onDecrement: (st: string, sbt: string, sz: string, gsm?: string, item?: any) => void,
  onEdit: (st: string, sbt: string, item: any) => void,
  onDelete: (st: string, sbt: string, sz: string, gsm: string, id: string) => void,
  canEdit: boolean
}) => {
  let leftCol: any[] = [];
  let rightCol: any[] = [];
  let maxRows = 0;
  let allItems: any[] = [];

  if (section.title === "280 GSM SECTION") {
    section.subSections.forEach((sub: any) => {
      sub.items.forEach((item: any) => allItems.push({ ...item, subTitle: sub.title }));
    });
    
    const singleItems = allItems.filter(item => typeof item.size === 'string' && !item.size.includes('*')).sort((a, b) => sortSizes(a.size, b.size));
    const doubleItems = allItems.filter(item => typeof item.size === 'string' && item.size.includes('*')).sort((a, b) => sortSizes(a.size, b.size));
    
    const allExpandedItems = [
      { isHeader: true, title: 'SINGLE SIZES' },
      ...singleItems,
      { isHeader: true, title: 'DOUBLE SIZES' },
      ...doubleItems
    ];
    
    const targetSize = Math.ceil(allExpandedItems.length / 2);
    
    leftCol = allExpandedItems.slice(0, targetSize);
    rightCol = allExpandedItems.slice(targetSize);
    
    // Ensure both columns have headers
    if (leftCol.length > 0 && !leftCol[0].isHeader) {
        leftCol.unshift({ isHeader: true, title: 'SINGLE SIZES' });
    }
    if (rightCol.length > 0 && !rightCol[0].isHeader) {
        const firstItem = rightCol[0];
        const isDouble = firstItem.size && firstItem.size.includes('*');
        const header = isDouble ? { isHeader: true, title: 'DOUBLE SIZES' } : { isHeader: true, title: 'SINGLE SIZES' };
        if (!rightCol.some(item => item.isHeader && item.title === header.title)) {
            rightCol.unshift(header);
        }
    }
    
    maxRows = Math.max(leftCol.length, rightCol.length);
    allItems = allExpandedItems;
  } else if (section.title === "150, 100 GSM SECTION") {
    section.subSections.forEach((sub: any) => {
      const subItems = sub.items.map((item: any) => ({ ...item, subTitle: sub.title }));
      if (sub.title === "150") {
        leftCol.push({ isHeader: true, title: sub.title }, ...subItems);
      } else if (sub.title === "100") {
        rightCol.push({ isHeader: true, title: sub.title }, ...subItems);
      }
    });                
    maxRows = Math.max(leftCol.length, rightCol.length);
    allItems = [...leftCol, ...rightCol];
  } else {
    // Other sections get generic split
    if (section.subSections) {
      section.subSections.forEach((sub: any) => {
        const excludedTitles = ["SINGLE SIZE"];
        if (!excludedTitles.includes(sub.title)) {
          allItems.push({ isHeader: true, title: sub.title });
        }
        sub.items.forEach((item: any) => allItems.push({ ...item, subTitle: sub.title }));
      });
    }
  
    const half = Math.ceil(allItems.length / 2);
    leftCol = allItems.slice(0, half);
    rightCol = allItems.slice(half);
    maxRows = half;
  }

  return (
    <div className="mb-8 bg-white rounded-3xl shadow-sm border border-slate-400 overflow-hidden">
      <div className="px-4 py-3 bg-[#0f2a43] flex items-center justify-center border-b border-white/10">
        <h3 className="text-xs md:text-sm font-bold text-white uppercase tracking-widest">{section.title}</h3>
      </div>
      <div className="overflow-x-auto custom-scrollbar">
        {/* Desktop View: Two Columns */}
        <table className="hidden lg:table w-full border-collapse text-sm font-bold uppercase tracking-wider table-auto">
          <thead>
            <tr className="bg-slate-50/50 text-slate-500 border-b border-slate-400">
              <th className="px-4 py-3 border-l border-r border-slate-400 text-center whitespace-nowrap text-[10px] tracking-widest">SIZE</th>
              <th className="px-4 py-3 border-r border-slate-400 text-center whitespace-nowrap text-[10px] tracking-widest">GSM</th>
              <th className="px-4 py-3 border-r border-slate-400 text-center whitespace-nowrap text-[10px] tracking-widest">STOCK</th>
              <th className="px-4 py-3 border-r border-slate-400 text-center whitespace-nowrap text-[10px] tracking-widest">ACTION</th>
              
              <th className="px-4 py-3 border-r border-slate-400 text-center whitespace-nowrap text-[10px] tracking-widest">SIZE</th>
              <th className="px-4 py-3 border-r border-slate-400 text-center whitespace-nowrap text-[10px] tracking-widest">GSM</th>
              <th className="px-4 py-3 border-r border-slate-400 text-center whitespace-nowrap text-[10px] tracking-widest">STOCK</th>
              <th className="px-4 py-3 border-r border-slate-400 text-center whitespace-nowrap text-[10px] tracking-widest">ACTION</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: maxRows }).map((_, idx) => (
              <tr key={`${section.title}-${idx}`} className="border-b border-slate-400 hover:bg-slate-50 transition-colors">
                {/* Left Column */}
                {leftCol[idx] ? (
                  leftCol[idx].isHeader ? (
                    <td colSpan={4} className="bg-[#0f2a43] py-1.5 px-4 text-center text-[10px] font-bold text-white uppercase tracking-widest border-l border-r border-slate-400">
                      {leftCol[idx].title}
                    </td>
                  ) : (
                    <InventoryRow 
                      item={leftCol[idx]} 
                      sectionTitle={section.title} 
                      subTitle={leftCol[idx].subTitle}
                      onIncrement={onIncrement}
                      onDecrement={onDecrement}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      isAdmin={canEdit}
                    />
                  )
                ) : (
                  <td colSpan={4} className="border-l border-r border-slate-400 px-4 py-2"></td>
                )}

                {/* Right Column */}
                {rightCol[idx] ? (
                  rightCol[idx].isHeader ? (
                    <td colSpan={4} className="bg-[#0f2a43] py-1.5 px-4 text-center text-[10px] font-bold text-white uppercase tracking-widest border-r border-slate-400">
                      {rightCol[idx].title}
                    </td>
                  ) : (
                    <InventoryRow 
                      item={rightCol[idx]} 
                      sectionTitle={section.title} 
                      subTitle={rightCol[idx].subTitle}
                      onIncrement={onIncrement}
                      onDecrement={onDecrement}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      isAdmin={canEdit}
                    />
                  )
                ) : (
                  <td colSpan={4} className="border-r border-slate-400 px-4 py-2"></td>
                )}
              </tr>
            ))}
          </tbody>
        </table>

        {/* Mobile View: Single Column */}
        <table className="lg:hidden w-full border-collapse text-[10px] font-bold uppercase tracking-wider min-w-[300px]">
          <thead>
            <tr className="bg-slate-50/50 text-slate-500 border-b border-slate-400">
              <th className="px-2 py-3 border-l border-r border-slate-400 text-center w-16 text-[10px] tracking-widest">SIZE</th>
              <th className="px-2 py-3 border-r border-slate-400 text-center w-12 text-[10px] tracking-widest">GSM</th>
              <th className="px-2 py-3 border-r border-slate-400 text-center w-16 text-[10px] tracking-widest">STOCK</th>
              <th className="px-2 py-3 border-r border-slate-400 text-center w-24 text-[10px] tracking-widest">ACTION</th>
            </tr>
          </thead>
          <tbody>
            {allItems.map((item, idx) => (
              <tr key={item.isHeader ? `${section.title}-header-${item.title}` : `${section.title}-${item.size}-${item.gsm}-${idx}`} className="border-b border-slate-400 hover:bg-slate-50 transition-colors">
                {item.isHeader ? (
                  <td colSpan={4} className="bg-[#0f2a43] py-1.5 px-4 text-center text-[10px] font-bold text-white uppercase tracking-widest border-l border-r border-slate-400">
                    {item.title}
                  </td>
                ) : (
                  <InventoryRow 
                    item={item} 
                    sectionTitle={section.title} 
                    subTitle={item.subTitle}
                    onIncrement={onIncrement}
                    onDecrement={onDecrement}
                    onEdit={onEdit}
                    onDelete={onDelete}
                    isAdmin={canEdit}
                  />
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const SidebarItem = ({ 
  icon: Icon, 
  label, 
  active, 
  onClick,
  badge
}: { 
  icon: any, 
  label: string, 
  active?: boolean, 
  onClick?: () => void,
  badge?: number
}) => (
  <button
    onClick={onClick}
    className={cn(
      "w-full flex items-center justify-between px-3 py-1.5 text-xs font-medium rounded-xl transition-all relative my-0.5 text-left cursor-pointer",
      active 
        ? "bg-blue-600 text-white font-bold shadow-xs" 
        : "text-slate-300 hover:bg-white/10 hover:text-white"
    )}
  >
    <div className="flex items-center gap-2.5 min-w-0 truncate">
      <Icon size={16} className="shrink-0" />
      <span className="truncate">{label}</span>
      {badge !== undefined && badge > 0 && (
        <span className="bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.2 rounded-full min-w-[16px] flex items-center justify-center shrink-0 ml-auto mr-1">
          {badge}
        </span>
      )}
    </div>
    {active && <ChevronRight size={13} className="shrink-0 opacity-80" />}
  </button>
);

const SectionHeader = ({ label }: { label: string }) => (
  <div className="px-3 py-1 mt-2.5 mb-0.5 text-[9px] font-bold text-slate-400 uppercase tracking-widest">
    {label}
  </div>
);

const StatCard = ({ 
  label, 
  value, 
  icon: Icon, 
  trend, 
  status,
  iconBg
}: { 
  label: string, 
  value: string | number, 
  icon: any, 
  trend?: string,
  status?: string,
  iconBg: string
}) => (
  <div className="bg-white p-4 md:p-6 rounded-3xl shadow-sm border border-slate-400 flex items-center justify-between">
    <div className="min-w-0">
      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 truncate">{label}</p>
      <h3 className="text-2xl md:text-3xl font-bold text-slate-800 truncate">{value}</h3>
      {trend && <p className="text-xs font-medium text-emerald-500 mt-1 flex items-center gap-1">
        <TrendingUp size={12} /> {trend}
      </p>}
      {status && <p className="text-[10px] font-bold text-rose-500 mt-1 uppercase tracking-wider truncate">
        ⚠ {status}
      </p>}
    </div>
    <div className={cn("p-2.5 md:p-4 rounded-2xl shrink-0 ml-4", iconBg)}>
      <Icon className="text-slate-600 w-4 h-4 md:w-5 md:h-5" />
    </div>
  </div>
);

const ChangePasswordTab = ({ currentUserId, staffs, onPasswordChanged }: { currentUserId: string | null, staffs: any[], onPasswordChanged: () => void }) => {
  const [username, setUsername] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);

  useEffect(() => {
    if (currentUserId) {
      const user = staffs.find(s => s.id === currentUserId);
      if (user) {
        setUsername(user.username || '');
      }
    }
  }, [currentUserId, staffs]);

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserId) {
      toast.error("User session not found. Please log in again.");
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    if (newPassword && newPassword.length < 4) {
      toast.error("Password must be at least 4 characters long.");
      return;
    }

    setIsUpdating(true);
    try {
      const user = staffs.find(s => s.id === currentUserId);
      if (!user) {
        toast.error("User not found in database.");
        setIsUpdating(false);
        return;
      }

      if (user.password !== currentPassword) {
        toast.error("Incorrect current password.");
        setIsUpdating(false);
        return;
      }

      const updateData: any = {
        username: username
      };

      if (newPassword) {
        updateData.password = newPassword;
      }

      await updateDoc(doc(db, 'staffs', currentUserId), updateData);

      toast.success("Account updated successfully!");
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onPasswordChanged();
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'staffs');
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-120px)] p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-[340px] bg-white p-5 sm:p-6 rounded-[24px] shadow-sm border border-slate-200"
      >
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 bg-blue-50 text-blue-600 rounded-xl flex items-center justify-center shrink-0">
          <Shield size={20} />
        </div>
        <div>
          <h2 className="text-lg font-bold text-slate-800 uppercase tracking-tight leading-none">Security Settings</h2>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest mt-1">Update account details</p>
        </div>
      </div>

      <form onSubmit={handleUpdatePassword} className="space-y-3">
        <div className="space-y-1">
          <label className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Username</label>
          <input 
            type="text" 
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 font-bold text-sm"
            placeholder="Username"
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Current Password</label>
          <input 
            type="password" 
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 font-bold text-sm"
            placeholder="••••••••"
            required
          />
        </div>

        <div className="space-y-1">
          <label className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">New Password</label>
          <input 
            type="password" 
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 font-bold text-sm"
            placeholder="••••••••"
          />
        </div>

        <div className="space-y-1">
          <label className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.2em] ml-1">Confirm New Password</label>
          <input 
            type="password" 
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all text-slate-800 font-bold text-sm"
            placeholder="••••••••"
          />
        </div>

        <button 
          type="submit"
          disabled={isUpdating}
          className="w-full p-4 bg-blue-600 text-white rounded-xl font-bold uppercase tracking-[0.2em] hover:bg-blue-700 transition-all shadow-lg shadow-blue-500/25 active:scale-[0.98] disabled:opacity-50 text-sm mt-2"
        >
          {isUpdating ? 'UPDATING...' : 'UPDATE ACCOUNT'}
        </button>
      </form>
    </motion.div>
    </div>
  );
};

export default function App() {
  const [activeTab, setActiveTab] = useState('Dashboard');
  const [adminTab, setAdminTab] = useState('Overview');
  const [inventory, setInventory] = useState(inventoryData);
  const [isAuthenticated, setIsAuthenticated] = useState(true);
  const [userRole, setUserRole] = useState<string | null>(() => localStorage.getItem('userRole') || 'Viewer');
  const [userPages, setUserPages] = useState<string[]>(() => {
    const saved = localStorage.getItem('userPages');
    return saved ? JSON.parse(saved) : ['Dashboard', 'Inventory', 'Movement', 'Planning', 'Tools'];
  });
  const [userName, setUserName] = useState(() => localStorage.getItem('userName') || 'Guest User');
  const [currentUserId, setCurrentUserId] = useState<string | null>(() => localStorage.getItem('currentUserId'));
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const initialSyncDoneRef = useRef(false);

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    try {
      // Perform a smooth background sync without destroying active real-time listeners
      const snapshot = await getDocs(collection(db, 'inventory'));
      if (!snapshot.empty) {
        const inventoryList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const structuredInventory = reconstructInventory(inventoryList);
        setInventory(structuredInventory);
      }
      toast.success('Records synced & up to date', { duration: 1500 });
    } catch (error) {
      console.warn('Sync notice:', error);
      toast.info('Connected with live database', { duration: 1200 });
    } finally {
      setTimeout(() => {
        setIsRefreshing(false);
      }, 400);
    }
  };

  useEffect(() => {
    setIsAuthReady(true);
    const savedTab = localStorage.getItem('activeTab');
    if (savedTab) {
      setActiveTab(savedTab);
    } else {
      setActiveTab('Dashboard');
    }

    const handleNavEvent = (e: any) => {
      if (e.detail) {
        setActiveTab(e.detail);
      }
    };
    window.addEventListener('navigate-to-tab', handleNavEvent);
    return () => {
      window.removeEventListener('navigate-to-tab', handleNavEvent);
    };
  }, []);

  useEffect(() => {
    localStorage.setItem('isAuthenticated', isAuthenticated.toString());
    if (userRole) localStorage.setItem('userRole', userRole);
    localStorage.setItem('userPages', JSON.stringify(userPages));
    localStorage.setItem('userName', userName);
    if (currentUserId) localStorage.setItem('currentUserId', currentUserId);
    else localStorage.removeItem('currentUserId');
  }, [isAuthenticated, userRole, userPages, userName, currentUserId]);

  useEffect(() => {
    localStorage.setItem('activeTab', activeTab);
  }, [activeTab]);

  const handleGoogleLogin = async () => {
    const provider = new GoogleAuthProvider();
    try {
      await signInWithPopup(auth, provider);
    } catch (error) {
      console.error("Google Login Error:", error);
      toast.error("Failed to login with Google. Please try again.");
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      if (currentUserId) {
        // If logged in as a specific user, go back to Guest Mode (Dashboard)
        setIsAuthenticated(true);
        setUserRole('Viewer');
        setUserName('Guest User');
        setUserPages(['Dashboard', 'Inventory', 'Movement', 'Planning', 'Tools']);
        setCurrentUserId(null);
        setActiveTab('Dashboard');
        localStorage.clear();
        // Set guest defaults for next session
        localStorage.setItem('isAuthenticated', 'true');
        localStorage.setItem('userRole', 'Viewer');
        localStorage.setItem('userName', 'Guest User');
      } else {
        // If already a guest, show Login Page to allow admin access
        setIsAuthenticated(false);
      }
    } catch (error) {
      console.error("Logout Error:", error);
    }
  };
  const [roles, setRoles] = useState([
    { id: 'admin', name: 'ADMINISTRATOR', permissions: ['dashboard', 'inventory', 'movement', 'planning', 'tools', 'admin'] },
    { id: 'editor', name: 'EDITOR', permissions: ['dashboard', 'inventory', 'movement', 'planning', 'tools'] },
    { id: 'viewer', name: 'VIEWER', permissions: ['dashboard', 'inventory', 'movement', 'planning', 'tools'] }
  ]);

  const hasPermission = (permission: string) => {
    if (!userRole) return false;
    
    // Admin has all permissions
    if (userRole.toLowerCase() === 'admin') return true;

    // Check if the permission (page) is in the user's allowed pages
    // Map permissions to page names
    const permissionMap: { [key: string]: string } = {
      'dashboard': 'Dashboard',
      'inventory': 'Inventory',
      'movement': 'Movement',
      'planning': 'Planning',
      'tools': 'Tools',
      'admin': 'Admin'
    };

    const pageName = permissionMap[permission];
    if (pageName && userPages.includes(pageName)) return true;
    
    const role = roles.find(r => r.id.toLowerCase() === userRole.toLowerCase());
    return role?.permissions.includes(permission) || false;
  };

  const isAdmin = userRole?.toLowerCase() === 'admin';
  const canEdit = isAdmin || userRole?.toLowerCase() === 'editor';
  const isViewer = userRole?.toLowerCase() === 'viewer';
  const [showNewSkuForm, setShowNewSkuForm] = useState(false);
  const [newSkuSize, setNewSkuSize] = useState('');
  const [newSkuGsm, setNewSkuGsm] = useState('280');
  const [newSkuStock, setNewSkuStock] = useState('0');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLowStockOnly, setIsLowStockOnly] = useState(false);
  
  const [editingItem, setEditingItem] = useState<{ sectionTitle: string, subTitle: string, item: any } | null>(null);
  const [deletingItem, setDeletingItem] = useState<{ sectionTitle: string, subTitle: string, size: string, gsm: string, id: string } | null>(null);
  const [stockInItem, setStockInItem] = useState<{ sectionTitle: string, subTitle: string, item: any, formData: any } | null>(null);
  const [stockOutItem, setStockOutItem] = useState<{ 
    sectionTitle: string, 
    subTitle: string, 
    item: any, 
    formData: any, 
    isWorkOrder?: boolean 
  } | null>(null);
  const [isProcessingStockOut, setIsProcessingStockOut] = useState(false);
  const [isProcessingStockIn, setIsProcessingStockIn] = useState(false);

  // Quick Tracker State
  const [quickTrackerViewMode, setQuickTrackerViewMode] = useState<'combiner' | 'inout'>('combiner');
  const [quickTrackerSearch, setQuickTrackerSearch] = useState('');
  const [selectedQuickTrackerItem, setSelectedQuickTrackerItem] = useState<{ sectionTitle: string, subTitle: string, item: any } | null>(null);
  const [quickTrackerMode, setQuickTrackerMode] = useState<'IN' | 'OUT'>('OUT');
  const [quickTrackerQty, setQuickTrackerQty] = useState('');
  const [quickTrackerHistory, setQuickTrackerHistory] = useState<any[]>([]);
  const [quickTrackerHistorySearch, setQuickTrackerHistorySearch] = useState('');
  const [quickTrackerStartDate, setQuickTrackerStartDate] = useState('');
  const [quickTrackerEndDate, setQuickTrackerEndDate] = useState('');

  // Stock In Logs State
  const [stockInLogs, setStockInLogs] = useState<any[]>([]);
  const [searchLogQuery, setSearchLogQuery] = useState('');
  const [logFilters, setLogFilters] = useState({
    date: '',
    month: '',
    size: '',
    gsm: '',
    quantity: '',
    company: '',
    invoice: '',
    storageLoc: '',
    remarks: ''
  });
  const [editingLog, setEditingLog] = useState<any | null>(null);

  // Stock Out Logs State
  const [stockOutLogs, setStockOutLogs] = useState<any[]>([]);
  const [searchStockOutLogQuery, setSearchStockOutLogQuery] = useState('');
  const [stockOutFilters, setStockOutFilters] = useState({
    date: '',
    size: '',
    gsm: '',
    out: '',
    unit: '',
    itemCode: '',
    workName: '',
    cutSize: '',
    sheets: '',
    status: '',
    deliveryDate: '',
    vehicle: '',
    location: '',
    remarks: ''
  });
  const [editingStockOutLog, setEditingStockOutLog] = useState<any | null>(null);
  const [searchAlertsQuery, setSearchAlertsQuery] = useState('');
  const [reorderDrafts, setReorderDrafts] = useState<Record<string, any>>({});
  const [reorderHistory, setReorderHistory] = useState<any[]>([]);
  const [searchReorderHistoryQuery, setSearchReorderHistoryQuery] = useState('');
  const [searchForecastQuery, setSearchForecastQuery] = useState('');
  const [velocityMonth, setVelocityMonth] = useState('August');
  const [velocityYear, setVelocityYear] = useState('2026');
  const [forecastMonth, setForecastMonth] = useState(() => new Date().toLocaleString('en-US', { month: 'long' }));
  const [forecastYear, setForecastYear] = useState(() => new Date().getFullYear().toString());
  const [forecastHorizon, setForecastHorizon] = useState<'30' | '60' | '90' | 'all'>('30');
  const [showCompanySuggestions, setShowCompanySuggestions] = useState(false);

  const volumeMTD = useMemo(() => {
    const now = new Date();
    const currentMonth = now.toLocaleString('default', { month: 'long' });
    const currentYear = now.getFullYear().toString();
    
    const inVolume = stockInLogs
      .filter(log => log.month === currentMonth && log.date.includes(currentYear))
      .reduce((acc, log) => acc + (log.quantity || 0), 0);
      
    const outVolume = stockOutLogs
      .filter(log => {
        const logDate = new Date(log.date);
        return logDate.getMonth() === now.getMonth() && logDate.getFullYear() === now.getFullYear();
      })
      .reduce((acc, log) => acc + (log.out || 0), 0);
      
    return inVolume + outVolume;
  }, [stockInLogs, stockOutLogs]);

  const dashboardMovementData = useMemo(() => {
    const last7Days = [...Array(7)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (6 - i));
      return d.toISOString().split('T')[0];
    });

    return last7Days.map(date => {
      const inQty = stockInLogs
        .filter(log => log.date === date)
        .reduce((acc, log) => acc + (log.quantity || 0), 0);
      const outQty = stockOutLogs
        .filter(log => log.date === date)
        .reduce((acc, log) => acc + (log.out || 0), 0);
      
      return {
        name: new Date(date).toLocaleDateString('en-US', { weekday: 'short' }),
        value: inQty + outQty
      };
    });
  }, [stockInLogs, stockOutLogs]);

  const topItemsStockData = useMemo(() => {
    const dates = [...Array(30)].map((_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (29 - i));
      return d.toISOString().split('T')[0];
    });
    
    const thirtyDaysAgoStr = dates[0];
    const volumeMap = new Map<string, number>();
    
    const addItemVolume = (size: string, gsm: string, vol: number) => {
      if (!size || !gsm) return;
      const key = `${size}-${gsm}`;
      volumeMap.set(key, (volumeMap.get(key) || 0) + vol);
    };

    stockInLogs.forEach(log => {
      if (log.date >= thirtyDaysAgoStr) {
        addItemVolume(log.size, log.gsm, log.quantity || 0);
      }
    });

    stockOutLogs.forEach(log => {
      if (log.date >= thirtyDaysAgoStr) {
        addItemVolume(log.size, log.gsm, log.out || 0);
      }
    });

    const topItems = Array.from(volumeMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(entry => entry[0]);

    if (topItems.length === 0) return { chartData: [], topItems: [] };

    const currentStockMap = new Map<string, number>();
    inventory.forEach(section => {
      section.subSections.forEach((sub: any) => {
        sub.items.forEach((item: any) => {
          const key = `${item.size}-${item.gsm}`;
          if (topItems.includes(key)) {
            currentStockMap.set(key, item.stock || 0);
          }
        });
      });
    });
    
    const dailyNetChanges = new Map<string, Map<string, number>>(); 
    dates.forEach(d => dailyNetChanges.set(d, new Map()));

    stockInLogs.forEach(log => {
      if (log.date >= dates[0]) {
        const key = `${log.size}-${log.gsm}`;
        if (topItems.includes(key) && dailyNetChanges.has(log.date)) {
          const dayMap = dailyNetChanges.get(log.date)!;
          dayMap.set(key, (dayMap.get(key) || 0) + (log.quantity || 0));
        }
      }
    });

    stockOutLogs.forEach(log => {
      if (log.date >= dates[0]) {
        const key = `${log.size}-${log.gsm}`;
        if (topItems.includes(key) && dailyNetChanges.has(log.date)) {
          const dayMap = dailyNetChanges.get(log.date)!;
          dayMap.set(key, (dayMap.get(key) || 0) - (log.out || 0));
        }
      }
    });

    const chartData = [];
    const runningStock = new Map(currentStockMap);
    const reversedDates = [...dates].reverse();
    
    for (const date of reversedDates) {
      const dataPoint: any = { date: new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) };
      const dayNet = dailyNetChanges.get(date)!;
      
      topItems.forEach(itemKey => {
        dataPoint[itemKey] = runningStock.get(itemKey) || 0;
        const netChangeToday = dayNet.get(itemKey) || 0;
        runningStock.set(itemKey, (runningStock.get(itemKey) || 0) - netChangeToday);
      });
      
      chartData.push(dataPoint);
    }

    return { chartData: chartData.reverse(), topItems };
  }, [stockInLogs, stockOutLogs, inventory]);

  const dashboardDistributionData = useMemo(() => {
    const sections = inventory.map(section => {
      const totalSectionStock = section.subSections.reduce((acc, sub) => 
        acc + sub.items.reduce((iAcc, item) => iAcc + (item.stock || 0), 0), 0
      );
      return {
        name: section.title.replace(' SECTION', ''),
        value: totalSectionStock
      };
    });

    const total = sections.reduce((acc, s) => acc + s.value, 0);
    if (total === 0) return [];

    const colors = ['#3b82f6', '#10b981', '#6366f1', '#f59e0b', '#ef4444'];
    return sections
      .filter(s => s.value > 0)
      .map((s, i) => ({
        ...s,
        value: Math.round((s.value / total) * 100),
        color: colors[i % colors.length]
      }));
  }, [inventory]);

    const { velocity280Single, velocity280Double, velocity200Double } = useMemo(() => {
    const map280Single = new Map();
    const map280Double = new Map();
    const map200Double = new Map();

    stockOutLogs.forEach(log => {
      if (!log.date) return;
      const d = new Date(log.date);
      if (isNaN(d.getTime())) return;

      const logYear = d.getFullYear().toString();
      const logMonth = d.toLocaleString('default', { month: 'long' });

      if (velocityMonth !== 'All' && logMonth.toLowerCase() !== velocityMonth.toLowerCase()) {
        return;
      }
      if (velocityYear !== 'All' && logYear !== velocityYear) {
        return;
      }

      const gsm = String(log.gsm || '').trim();
      const size = String(log.size || '').trim();
      const out = log.out || 0;
      if (!size) return;

      if (gsm === '280') {
        if (!size.includes('*')) {
          map280Single.set(size, (map280Single.get(size) || 0) + out);
        } else {
          map280Double.set(size, (map280Double.get(size) || 0) + out);
        }
      } else if (gsm === '200') {
        if (size.includes('*')) {
          map200Double.set(size, (map200Double.get(size) || 0) + out);
        }
      }
    });

    const processMap = (m) => {
      const sorted = Array.from(m.entries())
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 5);
      const max = sorted.length > 0 ? sorted[0].value : 100;
      return sorted.map(item => ({ ...item, max }));
    };

    return {
      velocity280Single: processMap(map280Single),
      velocity280Double: processMap(map280Double),
      velocity200Double: processMap(map200Double),
    };
  }, [stockOutLogs, velocityMonth, velocityYear]);
  const [calcInputs, setCalcInputs] = useState({
    gsm: '280',
    width: '60',
    length: '100',
    quantity: '1000'
  });

  // Job Card Generator State
  const [whatsappOrder, setWhatsappOrder] = useState('');
  const [jobCards, setJobCards] = useState<any[]>([]);
  const [cardPrefix, setCardPrefix] = useState<'EP' | 'FP'>('EP');

  // Work Order Creator State
  const [workOrderInputText, setWorkOrderInputText] = useState('');
  const [workOrderPrefix, setWorkOrderPrefix] = useState<'EP' | 'FP'>('EP');
  const [workOrderReview, setWorkOrderReview] = useState<any | null>(null);
  const [showWorkOrderSuccessModal, setShowWorkOrderSuccessModal] = useState(false);
  const [successWorkOrderDetails, setSuccessWorkOrderDetails] = useState<any | null>(null);

  const parseWorkOrderText = (text: string) => {
    let workName = '';
    let size = '';
    let gsm = '';
    let totalGross = '';
    let company = '';

    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    
    // For single line input
    if (lines.length === 1) {
      const line = lines[0];
      const sizeMatch = line.match(/(\d+\s*[*x×X]\s*\d+(?:\.\d+)?)/);
      const gsmMatch = line.match(/\b(100|130|150|180|200|230|250|280|300|350)\b/i);
      const qtyMatch = line.match(/(?:qty|quantity|quandity)[:\-]?\s*(\d+(?:\.\d+)?)/i);
      const compMatch = line.match(/(?:company|party|customer|client)[:\-]?\s*([A-Za-z0-9\s&.-]+)/i);
      
      if (sizeMatch) size = sizeMatch[1].replace(/\s+/g, '');
      if (gsmMatch) gsm = gsmMatch[1];
      if (qtyMatch) totalGross = qtyMatch[1];
      if (compMatch) company = compMatch[1].trim().toUpperCase();
      
      // Try to extract workName (first part before size)
      if (!workName) {
        const parts = line.split(/(?:size|gsm|qty|quantity|quandity|party|company|client)/i);
        workName = parts[0].replace(/^(?:item|product|work)[:\-]?\s*/i, '').trim();
      }
    } else {
        for (const line of lines) {
            const lower = line.toLowerCase();
            if (lower.startsWith('item') || lower.startsWith('product') || lower.startsWith('work')) {
                const parts = line.split(/[:\-]/);
                if (parts.length > 1) workName = parts.slice(1).join(':').trim();
            } else if (lower.startsWith('company') || lower.startsWith('party') || lower.startsWith('customer') || lower.startsWith('client')) {
                const parts = line.split(/[:\-]/);
                if (parts.length > 1) company = parts.slice(1).join(':').trim().toUpperCase();
            } else if (lower.startsWith('size')) {
                const parts = line.split(/[:\-]/);
                if (parts.length > 1) size = parts.slice(1).join(':').trim();
            } else if (lower.startsWith('gsm')) {
                const parts = line.split(/[:\-]/);
                if (parts.length > 1) gsm = parts.slice(1).join(':').trim();
            } else if (lower.startsWith('qty') || lower.startsWith('quantity') || lower.startsWith('quandity') || lower.startsWith('gross')) {
                const parts = line.split(/[:\-]/);
                if (parts.length > 1) totalGross = parts.slice(1).join(':').trim();
            } else {
                const sizeMatch = line.match(/(\d+\s*[*x×X]\s*\d+(?:\.\d+)?)/);
                const gsmMatch = line.match(/\b(100|130|150|180|200|230|250|280|300|350)\b/i);
                const qtyMatch = line.match(/(\d+(?:\.\d+)?)\s*(?:gross|pcs|sheets|kg)/i);
                const compMatch = line.match(/(?:company|party|customer|client)[:\-]?\s*([A-Za-z0-9\s&.-]+)/i);

                if (compMatch && !company) company = compMatch[1].trim().toUpperCase();
                if (sizeMatch && !size) size = sizeMatch[1].replace(/\s+/g, '');
                if (gsmMatch && !gsm) gsm = gsmMatch[1];
                if (qtyMatch && !totalGross) totalGross = line.replace(/^(?:qty|quantity|quandity|gross)[:\-]\s*/i, '').trim();
                else if (!workName) workName = line;
                else if (!size && sizeMatch) size = sizeMatch[1];
            }
        }
    }

    if (!size) {
      const m = text.match(/(\d+\s*[*x×X]\s*\d+(?:\.\d+)?)/);
      if (m) size = m[1].replace(/\s+/g, '');
    }
    if (!gsm) {
      const m = text.match(/\b(100|130|150|180|200|230|250|280|300|350)\b/i);
      if (m) gsm = m[1];
    }
    if (!totalGross) {
      const m = text.match(/(\d+(?:\.\d+)?)\s*(?:gross|pcs|sheets)/i);
      if (m) totalGross = m[0];
    }
    if (!company) {
      const compMatch = text.match(/(?:company|party|customer|client)[:\-]?\s*([A-Za-z0-9\s&.-]+)/i);
      if (compMatch) company = compMatch[1].trim().toUpperCase();
    }

    if (totalGross) {
      totalGross = totalGross.replace(/\s*\([^)]*\)/g, '').trim();
    }

    let itemCode = '';
    const codeMatch = workName.match(/^([A-Za-z]{1,5}[-_]?\d{3,6}[A-Za-z0-9\-_]*)\s*(?:[-:]\s*)?(.*)$/i);
    if (codeMatch) {
      itemCode = codeMatch[1].toUpperCase();
    }

    return { itemCode, workName, size, gsm, totalGross, company };
  };

  const parseQuantityToGross = (totalGrossStr: string) => {
    if (!totalGrossStr) return 0;
    const numMatch = totalGrossStr.match(/(\d+(?:\.\d+)?)/);
    if (!numMatch) return 0;
    const val = parseFloat(numMatch[1]) || 0;
    const lower = totalGrossStr.toLowerCase();
    // If it's sheets, convert to gross, if it's gross, return as is
    if (lower.includes('gross')) {
      return val;
    } else if (lower.includes('sheets') || lower.includes('pcs')) {
      return val / 144;
    }
    return val;
  };

  const findInventoryItem = (targetSize: string, targetGsm: string, inventoryList: any[]) => {
    const normSize = targetSize.replace(/["\s]/g, '').toLowerCase();
    const normGsm = targetGsm.toUpperCase().replace('GSM', '').replace(/["\s]/g, '').toLowerCase();

    for (const section of inventoryList) {
      if (!section?.subSections) continue;
      for (const sub of section.subSections) {
        if (!sub?.items) continue;
        for (const item of sub.items) {
          const itemSize = String(item.size || '').replace(/["\s]/g, '').toLowerCase();
          const itemGsm = String(item.gsm || '').toUpperCase().replace('GSM', '').replace(/["\s]/g, '').toLowerCase();
          if (itemSize === normSize && itemGsm === normGsm) {
            return {
              item,
              sectionTitle: section.title || '',
              subTitle: sub.title || '',
              stock: Number(item.stock) || 0
            };
          }
        }
      }
    }
    return null;
  };

  const handleCheckStockWorkOrder = () => {
    if (!workOrderInputText.trim()) {
      toast.error('Please paste a WhatsApp order first.');
      return;
    }
    const parsed = parseWorkOrderText(workOrderInputText);
    if (!parsed.workName || !parsed.size || !parsed.gsm || !parsed.totalGross) {
      toast.error('Incomplete order details. Please ensure Work Name, Size, GSM, and Quantity are present.');
      return;
    }

    const matchResult = findInventoryItem(parsed.size, parsed.gsm, inventory);
    
    // Determine if Double Size (Gross) or Single Size (KG)
    const isDouble = parsed.size.includes('*');
    let requiredQty = 0;
    let availableQty = matchResult ? matchResult.stock : 0;
    
    if (isDouble) {
        // Double size: Process in Gross
        requiredQty = parseQuantityToGross(parsed.totalGross);
        // Assuming inventory stores double sizes in Gross as well
    } else {
        // Single size: Process in KG
        // Formula: (GSM * Width * Length * Qty) / 10,000,000
        const [width, length] = parsed.size.split(/[*x×X]/).map(Number);
        const gsmVal = Number(parsed.gsm);
        const grossVal = parseQuantityToGross(parsed.totalGross);
        const qtyInSheets = grossVal * 144;
        requiredQty = (gsmVal * width * length * qtyInSheets) / 10000000;
        // Inventory for single size is stored in KG
    }
    
    const projectedBalance = availableQty - requiredQty;
    const negativeVariance = Math.max(0, requiredQty - availableQty);

    // Calculate required sheets for Pending Works reference
    const requiredSheets = parseQuantityToGross(parsed.totalGross) * 144;

    const finalItemCode = parsed.itemCode || matchResult?.item?.itemCode || '';
    let finalCompany = parsed.company || '';
    if (!finalCompany && finalItemCode) {
      const lastLog = stockOutLogs.find(log => log.itemCode === finalItemCode && log.company) ||
                      pendingWorks.find(w => w.itemCode === finalItemCode && w.company);
      if (lastLog && lastLog.company) {
        finalCompany = lastLog.company.toUpperCase();
      }
    }

    setWorkOrderReview({
      itemCode: finalItemCode,
      company: finalCompany,
      workName: parsed.workName,
      size: parsed.size,
      gsm: parsed.gsm,
      totalGross: parsed.totalGross,
      requiredQty,
      requiredSheets, // Add back
      matchedItem: matchResult ? matchResult.item : null,
      sectionTitle: matchResult ? matchResult.sectionTitle : '',
      subTitle: matchResult ? matchResult.subTitle : '',
      availableStock: availableQty,
      projectedBalance,
      negativeVariance,
      isDouble,
      status: matchResult ? 'Matched' : 'Exact Stock Not Found'
    });
    toast.success('Stock verified and checked successfully!');
  };

  const handleProceedWorkOrder = async () => {
    if (!workOrderReview) {
      toast.error('Please check stock before proceeding.');
      return;
    }

    if (workOrderReview.status !== 'Matched') {
      toast.error('Cannot proceed: Exact stock not found.');
      return;
    }

    try {
      toast.loading('Processing work order and stock movement...', { id: 'wo-proc' });

      // Determine deduction delta based on unit type
      // Double sizes in Gross, Single in KG
      const delta = -workOrderReview.requiredQty; 

      await updateStock(
        workOrderReview.sectionTitle,
        workOrderReview.subTitle,
        workOrderReview.size,
        workOrderReview.gsm,
        delta,
        true
      );

      await addDoc(collection(db, 'pendingWorks'), {
        date: new Date().toISOString().split('T')[0],
        size: workOrderReview.size,
        gsm: workOrderReview.gsm,
        qty: workOrderReview.requiredQty,
        unit: workOrderReview.isDouble ? 'GROSS' : 'KG',
        company: workOrderReview.workName,
        itemCode: workOrderReview.matchedItem?.itemCode || '',
        workName: workOrderReview.workName,
        cutSize: workOrderReview.size,
        sheets: workOrderReview.requiredSheets, // Keep sheets for reference
        priority: 'HIGH',
        status: 'CUTTING',
        remarks: `WhatsApp Order Qty: ${workOrderReview.totalGross} (Negative Variance: ${workOrderReview.negativeVariance.toFixed(2)} ${workOrderReview.isDouble ? 'gross' : 'kg'})`,
        negativeVariance: workOrderReview.negativeVariance,
        timestamp: Timestamp.now()
      });

      toast.success('Work order processed and added to Pending Works!', { id: 'wo-proc' });
      setSuccessWorkOrderDetails(workOrderReview);
      setShowWorkOrderSuccessModal(true);
      setWorkOrderInputText('');
    } catch (error: any) {
      console.error('Work Order Processing Error:', error);
      toast.error(error.message || 'Failed to process work order', { id: 'wo-proc' });
    }
  };
  const [isGenerating, setIsGenerating] = useState(false);
  const [negativeStockWarning, setNegativeStockWarning] = useState<{
    sectionTitle: string,
    subTitle: string,
    size: string,
    gsm: string,
    delta: number,
    onConfirm: () => Promise<void>,
    itemId?: string
  } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: '',
    message: '',
    onConfirm: () => {}
  });

  // Pending Works State
  const [pendingWorks, setPendingWorks] = useState<any[]>([]);
  const [searchPendingQuery, setSearchPendingQuery] = useState('');
  const [pendingWorksFilters, setPendingWorksFilters] = useState({
    date: '',
    size: '',
    gsm: '',
    qty: '',
    company: '',
    itemCode: '',
    workName: '',
    status: '',
    remarks: ''
  });
  const [editingPendingWork, setEditingPendingWork] = useState<any | null>(null);
  const [deliveringWork, setDeliveringWork] = useState<any | null>(null);
  const [isClearing, setIsClearing] = useState<string | null>(null);

  const handleClearCollection = (collectionName: string, label: string) => {
    setConfirmModal({
      isOpen: true,
      title: 'Confirm Deletion',
      message: `Are you sure you want to clear ALL ${label}? This action cannot be undone and will permanently delete all records from the database.`,
      onConfirm: async () => {
        setIsClearing(collectionName);
        try {
          const snapshot = await getDocs(collection(db, collectionName));
          const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
          await Promise.all(deletePromises);
          toast.success(`${label} cleared successfully`);
          if (collectionName !== 'auditLogs') {
            await logAction(`Cleared all ${label}`);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, collectionName);
        } finally {
          setIsClearing(null);
        }
      }
    });
  };
  const [isDelivering, setIsDelivering] = useState(false);
  const [deliveryFormData, setDeliveryFormData] = useState({ 
    vehicleNumber: 'KL65S7466', 
    deliveryLocation: 'AKP',
    deliveryDate: new Date().toISOString().split('T')[0]
  });

  const handleDeliverWork = async (work: any, deliveryData: any) => {
    try {
      const newLog = {
        date: work.date,
        deliveryDate: deliveryData.deliveryDate,
        size: work.size,
        gsm: work.gsm,
        out: work.qty,
        unit: work.unit,
        itemCode: work.itemCode,
        workName: work.workName,
        cutSize: work.cutSize,
        sheets: work.sheets,
        status: 'DELIVERED',
        vehicle: deliveryData.vehicleNumber,
        location: deliveryData.deliveryLocation,
        remarks: work.remarks || '',
        timestamp: Timestamp.now()
      };
      await addDoc(collection(db, 'stockOutLogs'), newLog);
      await deleteDoc(doc(db, 'pendingWorks', work.id));
      logAction(`Delivered work: ${work.workName}`);
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'pendingWorks/stockOutLogs');
      return false;
    }
  };

  // Admin Panel State
  const [staffs, setStaffs] = useState<any[]>([]);
  const [openDropdownId, setOpenDropdownId] = useState<number | null>(null);
  const [openApprovalDropdownId, setOpenApprovalDropdownId] = useState<number | null>(null);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<{ id: number, message: string, type: 'info' | 'success' | 'warning', persistent?: boolean }[]>([]);
  const lastRegistrationId = React.useRef<string | null>(localStorage.getItem('lastRegId'));

  const addNotification = (message: string, type: 'info' | 'success' | 'warning' = 'info', persistent: boolean = false) => {
    const id = Date.now();
    setNotifications(prev => [...prev, { id, message, type, persistent }]);
    if (!persistent) {
      setTimeout(() => {
        setNotifications(prev => prev.filter(n => n.id !== id));
      }, 8000);
    }
    
    // Play notification sound
    try {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
      audio.volume = 0.5;
      audio.play().catch(() => {}); // Ignore errors if browser blocks autoplay
    } catch (e) {}
  };

  useEffect(() => {
    if (hasPermission('admin') && activeTab === 'Admin Panel') {
      const pendingRegistrations = approvals.filter(a => a.type === 'User Registration' && a.status === 'Pending');
      if (pendingRegistrations.length > 0) {
        const latestReg = pendingRegistrations[0];
        if (latestReg.id !== lastRegistrationId.current) {
          addNotification(`New registration request from "${latestReg.username}"!`, 'warning', true);
          lastRegistrationId.current = latestReg.id;
          localStorage.setItem('lastRegId', latestReg.id);
        }
      }
    }
  }, [approvals, activeTab]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);

  // Firebase Real-time Listeners
  const reconstructInventory = (flatList: any[]) => {
    if (!flatList || !Array.isArray(flatList) || flatList.length === 0) {
      return inventoryData;
    }
    const sections: any[] = [];
    flatList.forEach(item => {
      const cleanGsm = String(item.gsm || '').toUpperCase().replace('GSM', '').trim();
      let computedSectionTitle = item.sectionTitle || `${cleanGsm} GSM SECTION`;
      
      const titlePartsStr = computedSectionTitle.toUpperCase().replace('GSM', '').replace('SECTION', '').replace(/\s+/g, '');
      const cleanGsmNoSpace = cleanGsm.replace(/\s+/g, '');
      
      if (!titlePartsStr.includes(cleanGsmNoSpace)) {
        computedSectionTitle = `${cleanGsm} GSM SECTION`;
      }

      let section = sections.find(s => s.title === computedSectionTitle);
      if (!section) {
        section = { title: computedSectionTitle, subSections: [] };
        sections.push(section);
      }
      let subSection = section.subSections.find((ss: any) => ss.title === item.subSectionTitle);
      if (!subSection) {
        subSection = { title: item.subSectionTitle, items: [] };
        section.subSections.push(subSection);
      }
      subSection.items.push(item);
    });
    
    // Remove duplicates globally across all sections and subsections
    const seenGlobalItems = new Set();
    sections.forEach(s => {
      s.subSections.forEach((ss: any) => {
        ss.items = ss.items.filter((item: any) => {
          const size = String(item.size || '').trim().toLowerCase();
          const gsm = String(item.gsm || '').trim().toLowerCase();
          const key = `${size}-${gsm}`;
          if (seenGlobalItems.has(key)) return false;
          seenGlobalItems.add(key);
          return true;
        });
      });
    });
    
    // Sort items within subsections
    sections.forEach(s => {
      s.subSections.sort((a: any, b: any) => {
        if (a.title === "SINGLE SIZE") return -1;
        if (b.title === "SINGLE SIZE") return 1;
        if (a.title === "DOUBLE SIZE") return -1;
        if (b.title === "DOUBLE SIZE") return 1;
        return a.title.localeCompare(b.title);
      });
      s.subSections.forEach((ss: any) => {
        ss.items.sort((a: any, b: any) => sortSizes(a.size, b.size));
      });
    });

    // Sort sections by GSM descending
    sections.sort((a, b) => {
      const getGsm = (title: string) => {
        const match = title.match(/(\d+)/);
        return match ? parseInt(match[1]) : 0;
      };
      
      const gsmA = getGsm(a.title);
      const gsmB = getGsm(b.title);
      
      if (gsmA !== gsmB) {
        return gsmB - gsmA;
      }
      return a.title.localeCompare(b.title);
    });

    return sections.length > 0 ? sections : inventoryData;
  };

  useEffect(() => {
    if (!isAuthReady || !isAuthenticated) return;

    const checkAndSeedInventory = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'inventory'));
        if (snapshot.empty) {
          console.log("Seeding inventory...");
          for (const section of inventoryData) {
            for (const subSection of section.subSections) {
              for (const item of subSection.items) {
                await addDoc(collection(db, 'inventory'), {
                  ...item,
                  sectionTitle: section.title,
                  subSectionTitle: subSection.title,
                  timestamp: Timestamp.now()
                });
              }
            }
          }
        } else {
          // Deduplicate existing inventory in Firestore
          const seenGlobalItems = new Set();
          const deletePromises: Promise<void>[] = [];
          
          for (const docSnap of snapshot.docs) {
            const data = docSnap.data();
            const size = String(data.size || '').trim().toLowerCase();
            const gsm = String(data.gsm || '').trim().toLowerCase();
            const key = `${size}-${gsm}`;
            
            if (seenGlobalItems.has(key)) {
              console.log(`Deleting duplicate doc: ${docSnap.id}`);
              deletePromises.push(deleteDoc(docSnap.ref));
            } else {
              seenGlobalItems.add(key);
            }
          }
          
          if (deletePromises.length > 0) {
            console.log(`Cleaning up ${deletePromises.length} duplicate entries from database...`);
            await Promise.all(deletePromises);
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'inventory');
      }
    };

    const checkAndSeedStaffs = async () => {
      try {
        const snapshot = await getDocs(collection(db, 'staffs'));
        if (snapshot.empty) {
          console.log("Seeding initial staffs...");
          const initialStaffs = [
            {
              id: 'admin-initial',
              uid: 'admin-initial',
              name: 'Master Administrator',
              username: 'admin',
              password: 'Enerpack2022',
              role: 'Admin',
              status: 'Active',
              pages: ['Dashboard', 'Inventory', 'Movement', 'Planning', 'Tools', 'Admin', 'Change Password'],
              createdAt: Timestamp.now()
            },
            {
              id: 'editor-initial',
              uid: 'editor-initial',
              name: 'System Editor',
              username: 'editor',
              password: 'editor',
              role: 'Editor',
              status: 'Active',
              pages: ['Dashboard', 'Inventory', 'Movement', 'Planning', 'Tools', 'Change Password'],
              createdAt: Timestamp.now()
            }
          ];
          for (const staff of initialStaffs) {
            const { id, ...data } = staff;
            await setDoc(doc(db, 'staffs', id), data);
          }
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'staffs');
      }
    };

    if (!initialSyncDoneRef.current) {
      initialSyncDoneRef.current = true;
      checkAndSeedInventory();
      checkAndSeedStaffs();
    }

    const staffsQuery = query(collection(db, 'staffs'), orderBy('name'));
    const unsubscribeStaffs = onSnapshot(staffsQuery, (snapshot) => {
      const staffList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setStaffs(staffList);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'staffs'));

    const approvalsQuery = query(collection(db, 'registrations'), orderBy('timestamp', 'desc'));
    const unsubscribeApprovals = onSnapshot(approvalsQuery, (snapshot) => {
      const approvalList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setApprovals(approvalList);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'registrations'));

    const auditLogsQuery = query(collection(db, 'auditLogs'), orderBy('timestamp', 'desc'));
    const unsubscribeAuditLogs = onSnapshot(auditLogsQuery, (snapshot) => {
      const logsList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setAuditLogs(logsList);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'auditLogs'));

    const inventoryQuery = query(collection(db, 'inventory'));
    const unsubscribeInventory = onSnapshot(inventoryQuery, (snapshot) => {
      const inventoryList = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const structuredInventory = reconstructInventory(inventoryList);
      setInventory(structuredInventory);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'inventory'));

    const stockInQuery = query(collection(db, 'stockInLogs'), orderBy('timestamp', 'desc'));
    const unsubscribeStockIn = onSnapshot(stockInQuery, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setStockInLogs(logs);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'stockInLogs'));

    const stockOutQuery = query(collection(db, 'stockOutLogs'), orderBy('timestamp', 'desc'));
    const unsubscribeStockOut = onSnapshot(stockOutQuery, (snapshot) => {
      const logs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setStockOutLogs(logs);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'stockOutLogs'));

    const pendingWorksQuery = query(collection(db, 'pendingWorks'), orderBy('timestamp', 'desc'));
    const unsubscribePendingWorks = onSnapshot(pendingWorksQuery, (snapshot) => {
      const works = snapshot.docs.map(docSnap => {
        const data = docSnap.data();
        let rawStatus = (data.status || 'CUTTING').toString().trim();
        let status = rawStatus.toUpperCase();
        // If a pending work doc has status DELIVERED or invalid, heal/sanitize to CUTTING because it is active in pending works
        if (status === 'DELIVERED') {
          status = 'CUTTING';
          updateDoc(docSnap.ref, { status: 'CUTTING' }).catch(() => {});
        }
        return { id: docSnap.id, ...data, status };
      });
      setPendingWorks(works);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'pendingWorks'));

    const quickTrackerHistoryQuery = query(collection(db, 'quickTrackerHistory'), orderBy('timestamp', 'desc'));
    const unsubscribeQuickTrackerHistory = onSnapshot(quickTrackerHistoryQuery, (snapshot) => {
      const history = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setQuickTrackerHistory(history);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'quickTrackerHistory'));

    const reorderHistoryQuery = query(collection(db, 'reorderHistory'), orderBy('timestamp', 'desc'));
    const unsubscribeReorderHistory = onSnapshot(reorderHistoryQuery, (snapshot) => {
      const history = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setReorderHistory(history);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'reorderHistory'));

    const jobCardsQuery = query(collection(db, 'jobCards'), orderBy('timestamp', 'desc'));
    const unsubscribeJobCards = onSnapshot(jobCardsQuery, (snapshot) => {
      const cards = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setJobCards(cards);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'jobCards'));

    const reorderDraftsQuery = query(collection(db, 'reorderDrafts'));
    const unsubscribeReorderDrafts = onSnapshot(reorderDraftsQuery, (snapshot) => {
      const drafts: Record<string, any> = {};
      snapshot.docs.forEach(doc => {
        drafts[doc.id] = doc.data();
      });
      setReorderDrafts(drafts);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'reorderDrafts'));

    return () => {
      unsubscribeStaffs();
      unsubscribeApprovals();
      unsubscribeAuditLogs();
      unsubscribeInventory();
      unsubscribeStockIn();
      unsubscribeStockOut();
      unsubscribePendingWorks();
      unsubscribeQuickTrackerHistory();
      unsubscribeReorderHistory();
      unsubscribeJobCards();
      unsubscribeReorderDrafts();
    };
  }, [isAuthenticated, isAuthReady]);

  const notifyAdmin = async (type: string, details: string) => {
    // In Firebase version, we can just log it or send a specific notification if needed
    // For now, we'll rely on the audit logs and registration requests
  };

  const logAction = async (action: string) => {
    try {
      await addDoc(collection(db, 'auditLogs'), {
        action,
        user: userName,
        timestamp: Timestamp.now()
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'auditLogs');
    }
  };

  const handleResetInventory = async () => {
    setConfirmModal({
      isOpen: true,
      title: 'Reset Inventory',
      message: 'Are you sure you want to reset the entire inventory to default? This will overwrite all current stock levels.',
      onConfirm: async () => {
        try {
          const snapshot = await getDocs(collection(db, 'inventory'));
          const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
          await Promise.all(deletePromises);
          
          console.log("Re-seeding inventory...");
          for (const section of inventoryData) {
            for (const subSection of section.subSections) {
              for (const item of subSection.items) {
                await addDoc(collection(db, 'inventory'), {
                  ...item,
                  sectionTitle: section.title,
                  subSectionTitle: subSection.title,
                  timestamp: Timestamp.now()
                });
              }
            }
          }
          
          await addDoc(collection(db, 'auditLogs'), {
            action: 'RESET_INVENTORY',
            details: 'Inventory reset to default values',
            timestamp: Timestamp.now(),
            user: userName || 'Admin'
          });
          
          toast.success("Inventory has been reset successfully.");
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, 'inventory');
        }
      }
    });
  };

  const handleSaveReorder = async (key: string, item: any) => {
    const tracking = reorderDrafts[key];
    if (!tracking || !tracking.company || tracking.ordQty === '0') {
      toast.error('Please enter supplier and order quantity');
      return;
    }

    const newHistoryEntry = {
      date: new Date().toISOString().split('T')[0],
      size: item.size,
      gsm: item.gsm,
      min: item.minQuantity || 500,
      curr: item.stock,
      short: (item.minQuantity || 500) - item.stock,
      company: tracking.company,
      ordQty: tracking.ordQty,
      ordDate: tracking.ordDate,
      expDelivery: tracking.expDelivery,
      status: tracking.status,
      remarks: tracking.remarks,
      timestamp: Timestamp.now()
    };

    try {
      await addDoc(collection(db, 'reorderHistory'), newHistoryEntry);
      // Delete draft if it exists
      const draftId = `${item.size}-${item.gsm}`;
      await deleteDoc(doc(db, 'reorderDrafts', draftId));
      logAction(`Reordered ${item.size}x${item.gsm} from ${tracking.company}`);
      toast.success('Reorder log saved successfully!');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'reorderHistory');
    }
  };

  const [showExportModal, setShowExportModal] = useState(false);
  const [exportType, setExportType] = useState<'xlsx' | 'pdf'>('xlsx');
  const [exportSource, setExportSource] = useState<'inventory' | 'stockIn' | 'stockOut' | 'pendingWorks' | 'demandForecast' | 'reorderAlerts'>('inventory');
  const [exportPeriod, setExportPeriod] = useState<'current' | 'period'>('current');
  const [exportStartDate, setExportStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [exportEndDate, setExportEndDate] = useState(new Date().toISOString().split('T')[0]);

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    if (!year || !month || !day) return dateStr;
    return `${day}-${month}-${year}`;
  };

  const handleInitiateExport = (type: 'xlsx' | 'pdf', source: 'inventory' | 'stockIn' | 'stockOut' | 'pendingWorks' | 'demandForecast' | 'reorderAlerts' = 'inventory') => {
    setExportType(type);
    setExportSource(source);
    setShowExportModal(true);
  };

  const handleFinalExport = () => {
    if (exportSource === 'inventory') {
      if (exportType === 'xlsx') handleExportXLSX();
      else handleExportPDF();
    } else if (exportSource === 'stockIn') {
      if (exportType === 'xlsx') handleExportStockInXLSX();
      else handleExportStockInPDF();
    } else if (exportSource === 'stockOut') {
      if (exportType === 'xlsx') handleExportStockOutXLSX();
      else handleExportStockOutPDF();
    } else if (exportSource === 'pendingWorks') {
      if (exportType === 'xlsx') handleExportPendingWorksXLSX();
      else handleExportPendingWorksPDF();
    } else if (exportSource === 'demandForecast') {
      if (exportType === 'xlsx') handleExportDemandForecastXLSX();
      else handleExportDemandForecastPDF();
    } else if (exportSource === 'reorderAlerts') {
      if (exportType === 'xlsx') handleExportReorderAlertXLSX();
      else handleExportReorderAlertPDF();
    }
    setShowExportModal(false);
  };

  const handleSaveToPdf = async () => {
    if (jobCards.length === 0) {
      toast.error('No job cards to export.');
      return;
    }

    setIsGenerating(true);
    try {
      await generateJobCardsPdf(jobCards);
    } catch (error: any) {
      console.error('PDF Generation Error:', error);
      toast.error('Failed to generate PDF. Error: ' + error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const getFinancialYear = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth();
    if (month >= 3) { // April is month 3
      return `${year.toString().slice(-2)}-${(year + 1).toString().slice(-2)}`;
    } else {
      return `${(year - 1).toString().slice(-2)}-${year.toString().slice(-2)}`;
    }
  };

  const generateJobCardNo = (prefix: string, index: number) => {
    const fy = getFinancialYear();
    const serial = (index + 1).toString().padStart(3, '0');
    return `${prefix}/${fy}/${serial}`;
  };

  const parseOrderLocally = (text: string) => {
    const items = [];
    const lines = text.split('\n').map(l => l.trim());

    let currentItem = { workName: '', size: '', gsm: '', totalGross: '', deliveryLoc: '', loadingDate: '' };

    const flushCurrent = () => {
      if (currentItem.workName || currentItem.size || currentItem.gsm || currentItem.totalGross) {
        items.push({
          workName: (currentItem.workName || '').replace(/^(?:item|product|work\s*name|work)[:\-]\s*/i, '').trim(),
          size: (currentItem.size || '').replace(/^(?:size)[:\-]\s*/i, '').trim(),
          gsm: (currentItem.gsm || '').replace(/^(?:gsm)[:\-]\s*/i, '').trim(),
          totalGross: (currentItem.totalGross || '').replace(/^(?:qty|quantity|quandity|gross)[:\-]\s*/i, '').trim(),
          deliveryLoc: '',
          loadingDate: ''
        });
      }
      currentItem = { workName: '', size: '', gsm: '', totalGross: '', deliveryLoc: '', loadingDate: '' };
    };

    for (const line of lines) {
      if (!line) {
        flushCurrent();
        continue;
      }

      const lower = line.toLowerCase();
      const sizeMatch = line.match(/(?:size)[\s*:-]*(\d+\s*[*x×X-]\s*\d+)|(\d+\s*[*x×X]\s*\d+)/i);
      const gsmMatch = line.match(/(?:gsm)[\s*:-]*(\d+)/i);
      const qtyMatch = line.match(/(?:qty|quantity|quandity|gross)[\s*:-]*(.+)/i);
      const itemMatch = line.match(/^(?:item|product|work\s*name|work)[:\-]\s*(.+)/i);

      if (itemMatch) {
        if (currentItem.workName || currentItem.size || currentItem.gsm || currentItem.totalGross) {
          flushCurrent();
        }
        currentItem.workName = itemMatch[1].trim();
      } else if (sizeMatch) {
        currentItem.size = (sizeMatch[1] || sizeMatch[2]).trim();
      } else if (gsmMatch) {
        currentItem.gsm = gsmMatch[1].trim();
      } else if (qtyMatch || lower.startsWith('qty') || lower.startsWith('quantity') || lower.startsWith('quandity') || lower.startsWith('gross')) {
        const colonIdx = line.indexOf(':');
        const dashIdx = line.indexOf('-');
        const idx = colonIdx !== -1 && dashIdx !== -1 ? Math.min(colonIdx, dashIdx) : (colonIdx !== -1 ? colonIdx : dashIdx);
        currentItem.totalGross = idx !== -1 ? line.substring(idx + 1).trim() : line;
      } else {
        if (currentItem.size || currentItem.gsm || currentItem.totalGross) {
          flushCurrent();
        }
        if (!currentItem.workName) {
          currentItem.workName = line;
        } else {
          currentItem.workName += ' ' + line;
        }
      }
    }
    flushCurrent();

    if (items.length === 0 && text.trim().length > 0) {
      items.push({
        workName: text.split('\n')[0].trim(),
        size: '57*86',
        gsm: '200',
        totalGross: '200 gross',
        deliveryLoc: '',
        loadingDate: ''
      });
    }

    return items;
  };

  const handleAiGenerate = async () => {
    if (!whatsappOrder.trim()) {
      toast.error('Please paste a WhatsApp order first.');
      return;
    }

    setIsGenerating(true);
    toast.loading('Parsing order...', { id: 'ai-parse' });

    let parsedCards: any[] = [];
    try {
      toast.loading('Calling AI model...', { id: 'ai-parse' });
      const response = await fetch('/api/generate-job-cards', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ whatsappOrder }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to generate job cards');
      }

      parsedCards = await response.json();
      toast.success('Order parsed successfully via AI!', { id: 'ai-parse' });
    } catch (error: any) {
      console.warn('AI Parsing Error (falling back to local parser):', error);
      toast.loading('AI parsing is temporarily unavailable. Trying local order parsing...', { id: 'ai-parse' });
      
      try {
        parsedCards = parseOrderLocally(whatsappOrder);
        if (parsedCards.length > 0) {
          toast.success('Order parsed successfully using local parser.', { id: 'ai-parse' });
        } else {
          throw new Error('Local parser could not extract items.');
        }
      } catch (localError: any) {
        console.error('Local Parsing Error:', localError);
        toast.error('Unable to read the order. Please check Product, Size, GSM and Quantity.', { id: 'ai-parse' });
        setIsGenerating(false);
        return;
      }
    }

    try {
      toast.loading('Generating job cards...', { id: 'ai-parse' });

      const newCards = parsedCards.map((card: any, index: number) => ({
        workName: (card.workName || whatsappOrder.split('\n')[0] || '').toString().replace(/^(?:item|product|work\s*name|work)[:\-]\s*/i, '').trim() || 'Custom Order Item',
        size: (card.size || '').toString().replace(/^(?:size)[:\-]\s*/i, '').trim() || '57*86',
        gsm: (card.gsm || '').toString().replace(/^(?:gsm)[:\-]\s*/i, '').trim() || '200',
        totalGross: (card.totalGross || '').toString().replace(/^(?:qty|quantity|quandity|gross)[:\-]\s*/i, '').trim() || '200 gross',
        deliveryLoc: card.deliveryLoc || '',
        jobCardNo: generateJobCardNo(cardPrefix, jobCards.length + index),
        date: new Date().toISOString().split('T')[0],
        loadingDate: '',
        timestamp: Timestamp.now()
      }));

      for (const card of newCards) {
        await addDoc(collection(db, 'jobCards'), card);
      }
      toast.success(`${newCards.length} job cards generated successfully!`, { id: 'ai-parse' });
      setWhatsappOrder('');
    } catch (dbError: any) {
      console.error('Database Error saving job cards:', dbError);
      toast.error(dbError.message || 'Failed to save job cards to database', { id: 'ai-parse' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleManualBlankCard = async () => {
    const newCard = {
      jobCardNo: generateJobCardNo(cardPrefix, jobCards.length),
      date: '',
      workName: '',
      size: '',
      gsm: '',
      totalGross: '',
      deliveryLoc: '',
      loadingDate: '',
      timestamp: Timestamp.now()
    };
    try {
      await addDoc(collection(db, 'jobCards'), newCard);
      toast.success('Manual job card added!');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'jobCards');
    }
  };

  // In-memory idempotency cache for transactions executed in this session
  const processedAdjustments = useRef<Set<string>>(new Set());

  /**
   * Single Authoritative Atomic Stock Adjustment Service
   * Formula: Closing Stock = Opening Stock + Signed Adjustment
   * - Increase (+): delta > 0 -> Closing = Opening + Qty
   * - Decrease (-): delta < 0 -> Closing = Opening - Qty
   * Atomic Firestore Transaction guarantees consistency, prevents race conditions,
   * rejects stale writes, and records an auditable stock adjustment ledger.
   */
  const applyStockAdjustment = async ({
    itemId,
    sectionTitle,
    subTitle,
    size,
    gsm,
    delta,
    force = false,
    onConfirmNegative,
    transactionId,
    source,
    remarks,
    unit
  }: {
    itemId?: string;
    sectionTitle?: string;
    subTitle?: string;
    size: string;
    gsm: string;
    delta: number;
    force?: boolean;
    onConfirmNegative?: () => Promise<void>;
    transactionId?: string;
    source?: string;
    remarks?: string;
    unit?: string;
  }): Promise<{ success: boolean; confirmedBalance?: number; openingBalance?: number; itemId?: string; error?: string }> => {
    // 1. Quantity Validation
    if (typeof delta !== 'number' || isNaN(delta) || !isFinite(delta)) {
      toast.error('Invalid adjustment quantity.');
      return { success: false, error: 'Invalid adjustment quantity' };
    }
    if (delta === 0) {
      toast.error('Adjustment quantity must be non-zero.');
      return { success: false, error: 'Zero adjustment quantity' };
    }

    // 2. Idempotency Check
    const finalTxId = transactionId || `adj_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    if (processedAdjustments.current.has(finalTxId)) {
      console.warn(`Transaction ID ${finalTxId} already processed. Returning cached success.`);
      return { success: true };
    }

    const cleanSize = String(size || '').trim();
    const cleanGsm = String(gsm || '').toUpperCase().replace('GSM', '').trim();
    const normSize = cleanSize.replace(/["\s]/g, '').replace(/x/gi, '*').toLowerCase();
    const normGsm = cleanGsm.replace(/["\s]/g, '').toLowerCase();

    // 3. Authoritative Document Resolution
    let targetDocRef: any = null;
    let initialDocData: any = null;

    if (itemId) {
      const candidateRef = doc(db, 'inventory', itemId);
      const snap = await getDoc(candidateRef);
      if (snap.exists()) {
        targetDocRef = candidateRef;
        initialDocData = snap.data();
      }
    }

    if (!targetDocRef) {
      // Direct query by size & GSM
      const qExact = query(
        collection(db, 'inventory'),
        where('size', '==', cleanSize),
        where('gsm', '==', cleanGsm)
      );
      const snapExact = await getDocs(qExact);
      if (!snapExact.empty) {
        targetDocRef = snapExact.docs[0].ref;
        initialDocData = snapExact.docs[0].data();
      } else {
        // Fallback scan across all inventory documents by normalized size & GSM
        const allSnap = await getDocs(collection(db, 'inventory'));
        const matched = allSnap.docs.find(d => {
          const dData = d.data();
          const dSize = String(dData.size || '').replace(/["\s]/g, '').replace(/x/gi, '*').toLowerCase();
          const dGsm = String(dData.gsm || '').toUpperCase().replace('GSM', '').replace(/["\s]/g, '').toLowerCase();
          return dSize === normSize && dGsm === normGsm;
        });
        if (matched) {
          targetDocRef = matched.ref;
          initialDocData = matched.data();
        }
      }
    }

    if (!targetDocRef) {
      const errMsg = `Inventory record not found for size: "${size}", GSM: "${gsm}". Adjustment stopped.`;
      console.error(errMsg);
      toast.error(errMsg);
      return { success: false, error: errMsg };
    }

    // 4. Atomic Firestore Transaction Execution
    try {
      const txResult = await runTransaction(db, async (tx) => {
        const itemSnap = await tx.get(targetDocRef);
        if (!itemSnap.exists()) {
          throw new Error(`Inventory item no longer exists in database.`);
        }

        const data = itemSnap.data() as any;
        const openingStock = Number(data.stock) || 0;
        const newStock = Math.round((openingStock + delta) * 100) / 100;

        // Check negative stock authorization
        if (newStock < 0 && !force) {
          return {
            requiresNegativeWarning: true,
            openingStock,
            newStock,
            data,
            docId: itemSnap.id
          };
        }

        const minQuantity = data.minQuantity !== undefined ? Number(data.minQuantity) : 100;
        tx.update(targetDocRef, {
          stock: newStock,
          isLow: newStock < minQuantity,
          lastUpdated: Timestamp.now()
        });

        return {
          requiresNegativeWarning: false,
          openingStock,
          newStock,
          data,
          docId: itemSnap.id
        };
      });

      if (txResult.requiresNegativeWarning) {
        setNegativeStockWarning({
          sectionTitle: sectionTitle || txResult.data.sectionTitle || '',
          subTitle: subTitle || txResult.data.subSectionTitle || '',
          size,
          gsm,
          delta,
          onConfirm: onConfirmNegative || (async () => {}),
          itemId: txResult.docId
        });
        return { success: false, error: 'Negative stock requires user confirmation' };
      }

      // Mark transaction ID as processed to prevent duplicate executions
      processedAdjustments.current.add(finalTxId);

      // 5. Authoritative Audit Trail Recording in stockAdjustments
      const isDouble = String(size).includes('*');
      const resolvedUnit = unit || (isDouble ? 'GROSS' : 'KG');
      const adjType = delta > 0 ? 'INCREASE' : 'DECREASE';

      try {
        await addDoc(collection(db, 'stockAdjustments'), {
          transactionId: finalTxId,
          itemId: txResult.docId,
          size: txResult.data.size || size,
          gsm: String(txResult.data.gsm || gsm).replace(/GSM/i, '').trim(),
          adjustmentType: adjType,
          quantity: Math.abs(delta),
          signedAdjustment: delta,
          unit: resolvedUnit,
          openingBalance: txResult.openingStock,
          closingBalance: txResult.newStock,
          date: new Date().toISOString().split('T')[0],
          timestamp: Timestamp.now(),
          user: userName || auth.currentUser?.displayName || 'Admin',
          remarks: remarks || '',
          source: source || (delta > 0 ? 'STOCK_IN' : 'STOCK_OUT')
        });
      } catch (auditError) {
        console.warn('Failed to record stockAdjustment audit ledger:', auditError);
      }

      // 6. Synchronize Local UI State Directly with Confirmed Transaction Result
      setInventory(prev => prev.map(sec => ({
        ...sec,
        subSections: sec.subSections.map((sub: any) => ({
          ...sub,
          items: sub.items.map((it: any) => {
            const isTargetId = Boolean(txResult.docId && it.id === txResult.docId);
            const itSize = String(it.size || '').replace(/["\s]/g, '').replace(/x/gi, '*').toLowerCase();
            const itGsm = String(it.gsm || '').toUpperCase().replace('GSM', '').replace(/["\s]/g, '').toLowerCase();
            const isTargetSku = itSize === normSize && itGsm === normGsm;

            if (isTargetId || isTargetSku) {
              const minQ = it.minQuantity !== undefined ? Number(it.minQuantity) : 100;
              return {
                ...it,
                stock: txResult.newStock,
                isLow: txResult.newStock < minQ
              };
            }
            return it;
          })
        }))
      })));

      return {
        success: true,
        confirmedBalance: txResult.newStock,
        openingBalance: txResult.openingStock,
        itemId: txResult.docId
      };
    } catch (txErr: any) {
      console.error('Stock adjustment transaction error:', txErr);
      handleFirestoreError(txErr, OperationType.UPDATE, 'inventory');
      toast.error(txErr.message || 'Failed to update stock');
      return { success: false, error: txErr.message };
    }
  };

  const updateStock = async (
    sectionTitle: string, 
    subTitle: string, 
    size: string, 
    gsm: string, 
    delta: number, 
    force: boolean = false, 
    onConfirm?: () => Promise<void>, 
    itemId?: string,
    meta?: { transactionId?: string; source?: string; remarks?: string; unit?: string }
  ): Promise<boolean> => {
    const res = await applyStockAdjustment({
      itemId,
      sectionTitle,
      subTitle,
      size,
      gsm,
      delta,
      force,
      onConfirmNegative: onConfirm,
      transactionId: meta?.transactionId,
      source: meta?.source,
      remarks: meta?.remarks,
      unit: meta?.unit
    });
    return res.success;
  };

  const updateStockByGlobal = async (size: string, gsm: string, delta: number, remarks?: string): Promise<boolean> => {
    const res = await applyStockAdjustment({
      size,
      gsm,
      delta,
      force: true,
      source: 'GLOBAL_SYNC',
      remarks
    });
    return res.success;
  };

  const handleIncrement = (sectionTitle: string, subTitle: string, size: string, gsm?: string, passedItem?: any) => {
    let item = passedItem;
    if (!item) {
      const normSize = String(size || '').replace(/["\s]/g, '').replace(/x/gi, '*').toLowerCase();
      const normGsm = gsm ? String(gsm).toUpperCase().replace('GSM', '').replace(/["\s]/g, '').toLowerCase() : '';
      for (const s of inventory) {
        for (const ss of s.subSections) {
          const found = ss.items.find((i: any) => {
            const isz = String(i.size || '').replace(/["\s]/g, '').replace(/x/gi, '*').toLowerCase();
            const igsm = String(i.gsm || '').toUpperCase().replace('GSM', '').replace(/["\s]/g, '').toLowerCase();
            return isz === normSize && (!normGsm || igsm === normGsm);
          });
          if (found) {
            item = found;
            break;
          }
        }
        if (item) break;
      }
    }
    
    if (item) {
      const now = new Date();
      const isDouble = String(item.size || size || '').includes('*');
      const unit = isDouble ? 'GROSS' : 'KG';
      setStockInItem({
        sectionTitle: sectionTitle || item.sectionTitle || '',
        subTitle: subTitle || item.subSectionTitle || '',
        item,
        formData: {
          date: now.toISOString().split('T')[0],
          month: now.toLocaleString('default', { month: 'long' }),
          company: '',
          quantity: '',
          invoiceNo: '',
          storageLocation: '',
          remarks: '',
          unit
        }
      });
    }
  };

  const handleConfirmStockIn = async () => {
    if (!stockInItem || !stockInItem.formData.quantity) return;
    if (isProcessingStockIn) return;
    
    const quantity = parseFloat(stockInItem.formData.quantity);
    if (isNaN(quantity) || quantity <= 0) {
      toast.error('Please enter a valid quantity greater than zero.');
      return;
    }

    setIsProcessingStockIn(true);
    const txId = `in_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const isDouble = String(stockInItem.item.size || '').includes('*');
    const unit = stockInItem.formData.unit || (isDouble ? 'GROSS' : 'KG');

    try {
      const success = await updateStock(
        stockInItem.sectionTitle, 
        stockInItem.subTitle, 
        stockInItem.item.size, 
        stockInItem.item.gsm, 
        quantity, 
        false, 
        undefined, 
        stockInItem.item.id,
        { transactionId: txId, source: 'STOCK_IN', remarks: stockInItem.formData.remarks, unit }
      );
      
      if (success) {
        try {
          await addDoc(collection(db, 'stockInLogs'), {
            transactionId: txId,
            date: stockInItem.formData.date,
            month: stockInItem.formData.month,
            size: stockInItem.item.size,
            gsm: stockInItem.item.gsm,
            quantity: quantity,
            unit,
            company: stockInItem.formData.company,
            invoice: stockInItem.formData.invoiceNo,
            storageLoc: stockInItem.formData.storageLocation,
            remarks: stockInItem.formData.remarks,
            timestamp: Timestamp.now()
          });
          logAction(`Stock In: ${quantity} ${unit} of ${stockInItem.item.size}x${stockInItem.item.gsm} for ${stockInItem.formData.company}`);
          setStockInItem(null);
          toast.success(`Successfully added +${quantity} ${unit} to Main Inventory`);
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, 'stockInLogs');
        }
      }
    } catch (err: any) {
      toast.error(err.message || 'Failed to update stock');
    } finally {
      setIsProcessingStockIn(false);
    }
  };

  const handleDecrement = (sectionTitle: string, subTitle: string, size: string, gsm?: string, passedItem?: any) => {
    let item = passedItem;
    if (!item) {
      const normSize = String(size || '').replace(/["\s]/g, '').replace(/x/gi, '*').toLowerCase();
      const normGsm = gsm ? String(gsm).toUpperCase().replace('GSM', '').replace(/["\s]/g, '').toLowerCase() : '';
      for (const s of inventory) {
        for (const ss of s.subSections) {
          const found = ss.items.find((i: any) => {
            const isz = String(i.size || '').replace(/["\s]/g, '').replace(/x/gi, '*').toLowerCase();
            const igsm = String(i.gsm || '').toUpperCase().replace('GSM', '').replace(/["\s]/g, '').toLowerCase();
            return isz === normSize && (!normGsm || igsm === normGsm);
          });
          if (found) {
            item = found;
            break;
          }
        }
        if (item) break;
      }
    }
    
    if (item) {
      const now = new Date();
      const isDouble = String(item.size || size || '').includes('*');
      const unit = isDouble ? 'GROSS' : 'KG';
      setStockOutItem({
        sectionTitle: sectionTitle || item.sectionTitle || '',
        subTitle: subTitle || item.subSectionTitle || '',
        item,
        formData: {
          date: now.toISOString().split('T')[0],
          month: now.toLocaleString('default', { month: 'long' }),
          company: '',
          quantity: '',
          itemCode: '',
          workName: '',
          unit,
          cuttingSize: item.size || '',
          sheets: '',
          status: 'Cutting',
          priority: 'Medium',
          remarks: ''
        }
      });
    }
  };

  const handleConfirmStockOut = async () => {
    if (!stockOutItem || !stockOutItem.formData.quantity) return;
    if (isProcessingStockOut) return;

    if (!canEdit) {
      toast.error('Permission denied: You do not have permission to process stock operations.');
      return;
    }
    
    const quantity = parseFloat(stockOutItem.formData.quantity);
    if (isNaN(quantity) || quantity <= 0) {
      toast.error('Please enter a valid quantity greater than zero.');
      return;
    }

    setIsProcessingStockOut(true);
    const txId = `out_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    const isDouble = String(stockOutItem.item?.size || stockOutItem.formData.cuttingSize || '').includes('*');
    const unit = stockOutItem.formData.unit || (isDouble ? 'GROSS' : 'KG');

    const followUp = async () => {
      try {
        const rawStatus = (stockOutItem.formData.status || 'CUTTING').toString().toUpperCase();
        const pendingStatus = rawStatus === 'DELIVERED' ? 'CUTTING' : rawStatus;
        
        // Ensure all fields are defined
        const sheetsValue = stockOutItem.formData.sheets !== undefined && stockOutItem.formData.sheets !== '' 
          ? parseInt(stockOutItem.formData.sheets) || 0 
          : 0;
        const workNameVal = stockOutItem.formData.workName || stockOutItem.item?.workName || '';
        const sizeVal = stockOutItem.item?.size || stockOutItem.formData.cuttingSize || '';
        const cutSizeVal = stockOutItem.formData.cuttingSize || sizeVal;
        const gsmVal = String(stockOutItem.item?.gsm || '').replace(/GSM/i, '').trim();

        // 1. Add to pendingWorks
        await addDoc(collection(db, 'pendingWorks'), {
          transactionId: txId,
          date: stockOutItem.formData.date || new Date().toISOString().split('T')[0],
          size: sizeVal,
          gsm: gsmVal,
          qty: quantity,
          unit,
          company: stockOutItem.formData.company || '',
          itemCode: stockOutItem.formData.itemCode || '',
          workName: workNameVal,
          cutSize: cutSizeVal,
          sheets: sheetsValue,
          priority: (stockOutItem.formData.priority || 'MEDIUM').toUpperCase(),
          status: pendingStatus,
          remarks: stockOutItem.formData.remarks || '',
          timestamp: Timestamp.now()
        });
        
        logAction(`Stock out processed: ${workNameVal} (${quantity} ${unit})`);
        toast.success(`Deducted ${quantity} ${unit} from Main Inventory & added to Pending Works!`);
        
        if (stockOutItem.isWorkOrder) {
          setSuccessWorkOrderDetails({
            workName: workNameVal,
            size: sizeVal,
            gsm: gsmVal,
            totalGross: stockOutItem.formData.quantity + ' ' + unit
          });
          setShowWorkOrderSuccessModal(true);
        }
        
        setStockOutItem(null);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, 'pendingWorks');
      } finally {
        setIsProcessingStockOut(false);
      }
    };
    
    try {
      const success = await updateStock(
        stockOutItem.sectionTitle, 
        stockOutItem.subTitle, 
        stockOutItem.item?.size || stockOutItem.formData.cuttingSize, 
        stockOutItem.item?.gsm || '', 
        -quantity, 
        false, 
        followUp,
        stockOutItem.item?.id,
        { transactionId: txId, source: 'STOCK_OUT', remarks: stockOutItem.formData.remarks, unit }
      );
      
      if (success) {
        await followUp();
      } else {
        setIsProcessingStockOut(false);
      }
    } catch (err: any) {
      setIsProcessingStockOut(false);
      toast.error(err.message || 'Failed to update stock');
    }
  };

  const handleDeletePendingWork = async (work: any) => {
    if (!work) return;
    const qtyToRestore = Number(work.qty) || 0;
    const willRestore = work.status !== 'CANCELLED' && qtyToRestore > 0;

    setConfirmModal({
      isOpen: true,
      title: 'Delete Pending Work',
      message: `Are you sure you want to delete pending work "${work.workName}"? ${willRestore ? `This will restore ${qtyToRestore} units of ${work.size} (${work.gsm} GSM) back to the main inventory.` : ''}`,
      onConfirm: async () => {
        try {
          if (willRestore) {
            await updateStockByGlobal(work.size, work.gsm, qtyToRestore);
          }
          await deleteDoc(doc(db, 'pendingWorks', work.id));
          if (editingPendingWork && editingPendingWork.id === work.id) {
            setEditingPendingWork(null);
          }
          await logAction(`Deleted pending work: ${work.workName} ${willRestore ? `and restored ${qtyToRestore} units to inventory` : ''}`);
          toast.success(`Deleted "${work.workName}" ${willRestore ? `and restored ${qtyToRestore} units to main inventory` : ''}`);
        } catch (error) {
          handleFirestoreError(error, OperationType.DELETE, `pendingWorks/${work.id}`);
        }
      }
    });
  };

  const handleDelete = (sectionTitle: string, subTitle: string, size: string, gsm: string, id: string) => {
    setDeletingItem({ sectionTitle, subTitle, size, gsm, id });
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    const { sectionTitle, subTitle, size, gsm, id } = deletingItem;

    try {
      if (id) {
        await deleteDoc(doc(db, 'inventory', id));
      } else {
        const q = query(
          collection(db, 'inventory'),
          where('size', '==', size),
          where('gsm', '==', gsm)
        );
        const snapshot = await getDocs(q);
        if (!snapshot.empty) {
          const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
          await Promise.all(deletePromises);
        }
      }

      // Optimistically update local state for immediate feedback
      setInventory(prev => prev.map(section => {
        if (section.title === sectionTitle) {
          return {
            ...section,
            subSections: section.subSections.map((sub: any) => {
              if (sub.title === subTitle) {
                return {
                  ...sub,
                  items: sub.items.filter((item: any) => item.size !== size || item.gsm !== gsm)
                };
              }
              return sub;
            })
          };
        }
        return section;
      }));

      logAction(`Deleted inventory item: ${size} (${gsm} GSM)`);
      toast.success(`SKU ${size} deleted successfully`);
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, 'inventory');
    } finally {
      setDeletingItem(null);
    }
  };

  const handleEdit = (sectionTitle: string, subTitle: string, item: any) => {
    setEditingItem({ 
      sectionTitle, 
      subTitle, 
      item: { 
        ...item,
        minQuantity: item.minQuantity || 100,
        remarks: item.remarks || ""
      } 
    });
  };

  const handleSaveEdit = async () => {
    if (!editingItem) return;
    const { sectionTitle, subTitle, item } = editingItem;
    
    try {
      const q = query(
        collection(db, 'inventory'), 
        where('sectionTitle', '==', sectionTitle),
        where('subSectionTitle', '==', subTitle),
        where('size', '==', item.size)
      );
      const snapshot = await getDocs(q);
      if (!snapshot.empty) {
        await updateDoc(snapshot.docs[0].ref, {
          ...item,
          isLow: item.stock < (item.minQuantity || 100)
        });
        logAction(`Updated inventory item: ${item.size}x${item.gsm}`);
      }
      setEditingItem(null);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'inventory');
    }
  };

  const handleAddSku = async () => {
    if (!newSkuSize) return;

    // Prevent duplicate entries
    const searchSize = String(newSkuSize).trim().toLowerCase();
    const searchGsm = String(newSkuGsm).trim().toLowerCase();
    
    let isDuplicate = false;
    for (const section of inventory) {
      for (const sub of section.subSections) {
        if (sub.items.some((item: any) => 
          String(item.size).trim().toLowerCase() === searchSize && 
          String(item.gsm).trim().toLowerCase() === searchGsm
        )) {
          isDuplicate = true;
          break;
        }
      }
      if (isDuplicate) break;
    }

    if (isDuplicate) {
      toast.error(`SKU ${newSkuSize} (${newSkuGsm} GSM) already exists in inventory.`);
      return;
    }
    
    const newItem = {
      size: newSkuSize,
      gsm: newSkuGsm,
      stock: parseInt(newSkuStock) || 0,
      isLow: (parseInt(newSkuStock) || 0) < 100,
      minQuantity: 100,
      remarks: ""
    };

    // Find section from dynamic inventory state
    const cleanGsm = newSkuGsm.toUpperCase().replace('GSM', '').trim();
    const section = inventory.find(s => {
      const titleParts = s.title.toUpperCase().replace('GSM', '').replace('SECTION', '').trim().split(/[\s&]+/);
      return titleParts.includes(cleanGsm);
    });
    const targetSection = section ? section.title : `${newSkuGsm.toUpperCase().includes('GSM') ? newSkuGsm.toUpperCase() : newSkuGsm.toUpperCase() + ' GSM'} SECTION`;

    // Find appropriate subsection Title
    let targetSubSection = "SINGLE SIZE"; 
    if (section) {
        if (newSkuSize.includes('*')) {
            // Try to find a subsection title that is likely "double", otherwise default
            const dSub = section.subSections.find((ss: any) => ss.title.toUpperCase().includes("DOUBLE"));
            targetSubSection = dSub ? dSub.title : "DOUBLE SIZE";
        } else {
            // Try to find a subsection title that is NOT "double", otherwise default
            const sSub = section.subSections.find((ss: any) => !ss.title.toUpperCase().includes("DOUBLE"));
            targetSubSection = sSub ? sSub.title : "SINGLE SIZE";
        }
    } else {
        targetSubSection = newSkuSize.includes('*') ? "DOUBLE SIZE" : "SINGLE SIZE";
    }

    try {
      await addDoc(collection(db, 'inventory'), {
        ...newItem,
        sectionTitle: targetSection,
        subSectionTitle: targetSubSection,
        timestamp: Timestamp.now()
      });
      logAction(`Added new SKU: ${newSkuSize}x${newSkuGsm}`);
      setShowNewSkuForm(false);
      setNewSkuSize('');
      setNewSkuStock('0');
      setNewSkuGsm('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, 'inventory');
    }
  };

  const getStockAtDate = (itemSize: string, itemGsm: string, targetDate: string) => {
    // Find current stock
    let currentStock = 0;
    for (const section of inventory) {
      for (const sub of section.subSections) {
        for (const item of sub.items) {
          if (item.size === itemSize && item.gsm === itemGsm) {
            currentStock = item.stock;
            break;
          }
        }
      }
    }

    // Adjust for movements after targetDate (inclusive)
    const afterIn = stockInLogs
      .filter(log => log.size === itemSize && log.gsm === itemGsm && log.date >= targetDate)
      .reduce((sum, log) => sum + (log.quantity || 0), 0);
    
    const afterOut = stockOutLogs
      .filter(log => log.size === itemSize && log.gsm === itemGsm && log.date >= targetDate)
      .reduce((sum, log) => sum + (log.out || 0), 0);

    return currentStock - afterIn + afterOut;
  };

  const handleExportXLSX = () => {
    let data = [];
    if (exportPeriod === 'current') {
      data = inventory.flatMap(section => 
        section.subSections.flatMap(sub => 
          sub.items.map(item => ({
            'Section': section.title,
            'Subsection': sub.title,
            'Size': item.size,
            'GSM': item.gsm,
            'Stock': item.stock,
            'Status': item.isLow ? 'Low Stock' : 'In Stock'
          }))
        )
      );
    } else {
      // Period Export
      data = inventory.flatMap(section => 
        section.subSections.flatMap(sub => 
          sub.items.map(item => {
            const opening = getStockAtDate(item.size, item.gsm, exportStartDate);
            const totalIn = stockInLogs
              .filter(log => log.size === item.size && log.gsm === item.gsm && log.date >= exportStartDate && log.date <= exportEndDate)
              .reduce((sum, log) => sum + (log.quantity || 0), 0);
            const totalOut = stockOutLogs
              .filter(log => log.size === item.size && log.gsm === item.gsm && log.date >= exportStartDate && log.date <= exportEndDate)
              .reduce((sum, log) => sum + (log.out || 0), 0);
            const closing = opening + totalIn - totalOut;

            return {
              'Section': section.title,
              'Subsection': sub.title,
              'Size': item.size,
              'GSM': item.gsm,
              'Opening Stock': opening,
              'Total In': totalIn,
              'Total Out': totalOut,
              'Closing Stock': closing
            };
          })
        )
      );
    }

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    const fileName = exportPeriod === 'current' 
      ? "EnerPack_Inventory_Current.xlsx" 
      : `EnerPack_Inventory_${exportStartDate}_to_${exportEndDate}.xlsx`;
    XLSX.utils.book_append_sheet(wb, ws, "Inventory");
    XLSX.writeFile(wb, fileName);
  };

  const handleExportPDF = () => {
    const doc = new jsPDF('p', 'mm', 'a4');
    const pageWidth = doc.internal.pageSize.getWidth();
    
    const renderHeader = (pageTitle: string) => {
      doc.setFontSize(16);
      doc.setTextColor(15, 42, 67);
      doc.text("ENER PACK INVENTORY", 14, 15);
      doc.setFontSize(8);
      doc.setTextColor(148, 163, 184);
      doc.text("CENTRAL WAREHOUSE TERMINAL", 14, 20);
      doc.setFontSize(10);
      doc.setTextColor(15, 42, 67);
      doc.text(pageTitle, pageWidth - 14, 15, { align: 'right' });
      doc.setDrawColor(226, 232, 240);
      doc.line(14, 25, pageWidth - 14, 25);
    };

    if (exportPeriod === 'current') {
      const renderSection = (section: any, startY: number) => {
      const allItems: any[] = [];
      section.subSections.forEach((sub: any) => {
        const excludedTitles = ["SINGLE SIZE"];
        if (!excludedTitles.includes(sub.title)) {
          allItems.push({ isHeader: true, title: sub.title });
        }
        sub.items.forEach((item: any) => allItems.push(item));
      });

      const half = Math.ceil(allItems.length / 2);
      const leftCol = allItems.slice(0, half);
      const rightCol = allItems.slice(half);
      
      const tableRows = [];
      for (let i = 0; i < half; i++) {
        const left = leftCol[i];
        const right = rightCol[i];
        
        const row: any[] = [];
        // Left part
        if (left) {
          if (left.isHeader) {
            row.push({ content: left.title, colSpan: 3, styles: { fillColor: [15, 42, 67], textColor: [255, 255, 255], halign: 'center', fontSize: 7, fontStyle: 'bold' } });
          } else {
            row.push(left.size, left.gsm, left.stock.toString());
          }
        } else {
          row.push('', '', '');
        }
        
        // Right part
        if (right) {
          if (right.isHeader) {
            row.push({ content: right.title, colSpan: 3, styles: { fillColor: [15, 42, 67], textColor: [255, 255, 255], halign: 'center', fontSize: 7, fontStyle: 'bold' } });
          } else {
            row.push(right.size, right.gsm, right.stock.toString());
          }
        } else {
          row.push('', '', '');
        }
        tableRows.push(row);
      }

      autoTable(doc, {
        startY: startY,
        head: [[{ content: section.title, colSpan: 6, styles: { fillColor: [15, 42, 67], textColor: [255, 255, 255], halign: 'center', fontStyle: 'bold', fontSize: 9 } }],
               ['SIZE', 'GSM', 'STOCK', 'SIZE', 'GSM', 'STOCK']],
        body: tableRows,
        theme: 'grid',
        headStyles: { fillColor: [248, 250, 252], textColor: [100, 116, 139], fontSize: 7, halign: 'center', fontStyle: 'bold' },
        columnStyles: {
          0: { halign: 'center', fontStyle: 'bold', cellWidth: 35 },
          1: { halign: 'center', textColor: [148, 163, 184], cellWidth: 21 },
          2: { halign: 'center', fontStyle: 'bold', cellWidth: 35 },
          3: { halign: 'center', fontStyle: 'bold', cellWidth: 35 },
          4: { halign: 'center', textColor: [148, 163, 184], cellWidth: 21 },
          5: { halign: 'center', fontStyle: 'bold', cellWidth: 35 },
        },
        styles: { fontSize: 7.5, cellPadding: 1.2, lineColor: [203, 213, 225], lineWidth: 0.1 },
        margin: { left: 14, right: 14 },
        didParseCell: (data) => {
          if (data.section === 'body') {
            const rowIndex = data.row.index;
            const colIndex = data.column.index;
            
            if (colIndex < 3 && leftCol[rowIndex] && !leftCol[rowIndex].isHeader && leftCol[rowIndex].isLow) {
                if (colIndex === 2) data.cell.styles.textColor = [244, 63, 94];
                data.cell.styles.fillColor = [255, 241, 242];
            }
            if (colIndex >= 3 && rightCol[rowIndex] && !rightCol[rowIndex].isHeader && rightCol[rowIndex].isLow) {
                if (colIndex === 5) data.cell.styles.textColor = [244, 63, 94];
                data.cell.styles.fillColor = [255, 241, 242];
            }
          }
        }
      });
      
      return (doc as any).lastAutoTable.finalY;
    };

    // Page 1: 280 and 250 Sections
    renderHeader("Page 1/2");
    let currentY1 = 30;
    
    const section280 = inventory.find(s => s.title.includes('280'));
    if (section280) {
      currentY1 = renderSection(section280, currentY1);
    }
    
    const section250 = inventory.find(s => s.title.includes('250'));
    if (section250) {
      currentY1 = renderSection(section250, currentY1 + 6);
    }

    // Page 2: All other sections
    doc.addPage();
    renderHeader("Page 2/2");
    let currentY2 = 30;
    
    const otherSections = inventory.filter(s => !s.title.includes('280') && !s.title.includes('250'));
    otherSections.forEach((section, idx) => {
      currentY2 = renderSection(section, currentY2 + (idx === 0 ? 0 : 6));
    });
    } else {
      // Period Export PDF
      renderHeader(`INVENTORY MOVEMENT REPORT (${formatDate(exportStartDate)} to ${formatDate(exportEndDate)})`);
      let currentY = 35;

      const data = inventory.flatMap(section => 
        section.subSections.flatMap(sub => 
          sub.items.map(item => {
            const opening = getStockAtDate(item.size, item.gsm, exportStartDate);
            const totalIn = stockInLogs
              .filter(log => log.size === item.size && log.gsm === item.gsm && log.date >= exportStartDate && log.date <= exportEndDate)
              .reduce((sum, log) => sum + (log.quantity || 0), 0);
            const totalOut = stockOutLogs
              .filter(log => log.size === item.size && log.gsm === item.gsm && log.date >= exportStartDate && log.date <= exportEndDate)
              .reduce((sum, log) => sum + (log.out || 0), 0);
            const closing = opening + totalIn - totalOut;

            return [
              item.size,
              item.gsm,
              opening.toString(),
              totalIn.toString(),
              totalOut.toString(),
              closing.toString()
            ];
          })
        )
      );

      autoTable(doc, {
        startY: currentY,
        head: [['SIZE', 'GSM', 'OPENING', 'TOTAL IN', 'TOTAL OUT', 'CLOSING']],
        body: data,
        theme: 'grid',
        styles: { fontSize: 8, cellPadding: 3 },
        headStyles: { fillColor: [15, 42, 67], textColor: [255, 255, 255], fontStyle: 'bold' },
        columnStyles: {
          2: { halign: 'center', fontStyle: 'bold' },
          3: { halign: 'center', textColor: [16, 185, 129] },
          4: { halign: 'center', textColor: [239, 68, 68] },
          5: { halign: 'center', fontStyle: 'bold' }
        }
      });
    }

    const fileName = exportPeriod === 'current' 
      ? "EnerPack_Inventory_Current.pdf" 
      : `EnerPack_Inventory_${exportStartDate}_to_${exportEndDate}.pdf`;
    doc.save(fileName);
  };

  const totalSkus = inventory.reduce((acc, section) => 
    acc + section.subSections.reduce((sacc, sub) => sacc + sub.items.length, 0), 0
  );
  
  const lowStockCount = inventory.reduce((acc, section) => 
    acc + section.subSections.reduce((sacc, sub) => 
      sacc + sub.items.filter(item => item.isLow).length, 0
    ), 0
  );

  const totalStock = inventory.reduce((acc, section) => 
    acc + section.subSections.reduce((sacc, sub) => 
      sacc + sub.items.reduce((isacc, item) => isacc + item.stock, 0), 0
    ), 0
  );

  const searchTerm = (quickTrackerHistorySearch || '').toLowerCase();
  const filteredQuickTrackerHistory = quickTrackerHistory.filter(entry => {
    const matchesSearch = 
      (entry.size || '').toLowerCase().includes(searchTerm) ||
      (entry.gsm?.toString() || '').toLowerCase().includes(searchTerm) ||
      (entry.type || '').toLowerCase().includes(searchTerm);
    
    const matchesDate = 
      (!quickTrackerStartDate || entry.date >= quickTrackerStartDate) &&
      (!quickTrackerEndDate || entry.date <= quickTrackerEndDate);
      
    return matchesSearch && matchesDate;
  });

  const searchLogQueryLower = (searchLogQuery || '').toLowerCase();
  const filteredLogs = stockInLogs.filter(log => {
    const matchesSearch = 
      (log.size || '').toLowerCase().includes(searchLogQueryLower) ||
      (log.company || '').toLowerCase().includes(searchLogQueryLower) ||
      (log.invoice || '').toLowerCase().includes(searchLogQueryLower) ||
      (log.month || '').toLowerCase().includes(searchLogQueryLower);

    const matchesFilters = 
      formatDate(log.date || '').toLowerCase().includes((logFilters.date || '').toLowerCase()) &&
      (log.month || '').toLowerCase().includes((logFilters.month || '').toLowerCase()) &&
      (log.size || '').toLowerCase().includes((logFilters.size || '').toLowerCase()) &&
      (log.gsm?.toString() || '').toLowerCase().includes((logFilters.gsm || '').toLowerCase()) &&
      (log.quantity?.toString() || '').toLowerCase().includes((logFilters.quantity || '').toLowerCase()) &&
      (log.company || '').toLowerCase().includes((logFilters.company || '').toLowerCase()) &&
      (log.invoice || '').toLowerCase().includes((logFilters.invoice || '').toLowerCase()) &&
      (log.storageLoc || '').toLowerCase().includes((logFilters.storageLoc || '').toLowerCase()) &&
      (log.remarks || '').toLowerCase().includes((logFilters.remarks || '').toLowerCase());

    return matchesSearch && matchesFilters;
  });

  const searchStockOutLogQueryLower = (searchStockOutLogQuery || '').toLowerCase();
  const filteredOutLogs = stockOutLogs.filter(log => {
    const matchesSearch = 
      (log.workName || '').toLowerCase().includes(searchStockOutLogQueryLower) ||
      (log.company || '').toLowerCase().includes(searchStockOutLogQueryLower) ||
      (log.itemCode || '').toLowerCase().includes(searchStockOutLogQueryLower);

    const matchesFilters = 
      formatDate(log.date || '').toLowerCase().includes((stockOutFilters.date || '').toLowerCase()) &&
      (log.size || '').toLowerCase().includes((stockOutFilters.size || '').toLowerCase()) &&
      (log.gsm?.toString() || '').toLowerCase().includes((stockOutFilters.gsm || '').toLowerCase()) &&
      (log.out?.toString() || '').toLowerCase().includes((stockOutFilters.out || '').toLowerCase()) &&
      (log.unit || '').toLowerCase().includes((stockOutFilters.unit || '').toLowerCase()) &&
      (log.itemCode || '').toLowerCase().includes((stockOutFilters.itemCode || '').toLowerCase()) &&
      (log.workName || '').toLowerCase().includes((stockOutFilters.workName || '').toLowerCase()) &&
      (log.cutSize || '').toLowerCase().includes((stockOutFilters.cutSize || '').toLowerCase()) &&
      (log.sheets?.toString() || '').toLowerCase().includes((stockOutFilters.sheets || '').toLowerCase()) &&
      (log.status || '').toLowerCase().includes((stockOutFilters.status || '').toLowerCase()) &&
      formatDate(log.deliveryDate || log.date || '').toLowerCase().includes((stockOutFilters.deliveryDate || '').toLowerCase()) &&
      (log.vehicle || '').toLowerCase().includes((stockOutFilters.vehicle || '').toLowerCase()) &&
      (log.location || '').toLowerCase().includes((stockOutFilters.location || '').toLowerCase()) &&
      (log.remarks || '').toLowerCase().includes((logFilters.remarks || '').toLowerCase());

    return matchesSearch && matchesFilters;
  });

  const searchPendingQueryLower = (searchPendingQuery || '').toLowerCase();
  const filteredPendingWorks = pendingWorks.filter(work => {
    const matchesSearch = 
      (work.workName || '').toLowerCase().includes(searchPendingQueryLower) ||
      (work.company || '').toLowerCase().includes(searchPendingQueryLower) ||
      (work.itemCode || '').toLowerCase().includes(searchPendingQueryLower) ||
      (work.size || '').toLowerCase().includes(searchPendingQueryLower);

    const matchesFilters = 
      formatDate(work.date || '').toLowerCase().includes((pendingWorksFilters.date || '').toLowerCase()) &&
      (work.size || '').toLowerCase().includes((pendingWorksFilters.size || '').toLowerCase()) &&
      (work.gsm?.toString() || '').toLowerCase().includes((pendingWorksFilters.gsm || '').toLowerCase()) &&
      (work.qty?.toString() || '').toLowerCase().includes((pendingWorksFilters.qty || '').toLowerCase()) &&
      (work.company || '').toLowerCase().includes((pendingWorksFilters.company || '').toLowerCase()) &&
      (work.itemCode || '').toLowerCase().includes((pendingWorksFilters.itemCode || '').toLowerCase()) &&
      (work.workName || '').toLowerCase().includes((pendingWorksFilters.workName || '').toLowerCase()) &&
      (work.status || '').toLowerCase().includes((pendingWorksFilters.status || '').toLowerCase()) &&
      (work.remarks || '').toLowerCase().includes((pendingWorksFilters.remarks || '').toLowerCase());

    return matchesSearch && matchesFilters;
  });

  const handleExportStockInXLSX = () => {
    const today = new Date().toISOString().split('T')[0];
    const sourceData = exportPeriod === 'current' 
      ? stockInLogs.filter(log => log.date === today)
      : stockInLogs.filter(log => log.date >= exportStartDate && log.date <= exportEndDate);

    const data = sourceData.map(log => ({
      'DATE': log.date,
      'MONTH': log.month,
      'SIZE': log.size,
      'GSM': log.gsm,
      'IN': log.quantity,
      'COMPANY': log.company,
      'INVOICE': log.invoice,
      'STORAGE LOC': log.storageLoc,
      'REMARKS': log.remarks
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    const fileName = exportPeriod === 'current' 
      ? `Stock_In_Logs_${today}.xlsx` 
      : `Stock_In_Logs_${exportStartDate}_to_${exportEndDate}.xlsx`;
    XLSX.utils.book_append_sheet(wb, ws, "Stock In Logs");
    XLSX.writeFile(wb, fileName);
  };

  const handleExportStockInPDF = () => {
    const today = new Date().toISOString().split('T')[0];
    const sourceData = exportPeriod === 'current' 
      ? stockInLogs.filter(log => log.date === today)
      : stockInLogs.filter(log => log.date >= exportStartDate && log.date <= exportEndDate);

    const doc = new jsPDF('l', 'mm', 'a4');
    doc.setFontSize(18);
    const title = exportPeriod === 'current' 
      ? `STOCK IN LOGS (${formatDate(today)})` 
      : `STOCK IN LOGS (${formatDate(exportStartDate)} to ${formatDate(exportEndDate)})`;
    doc.text(title, 14, 15);
    
    const tableData = sourceData.map(log => [
      log.date,
      log.month,
      log.size,
      log.gsm,
      log.quantity,
      log.company,
      log.invoice,
      log.storageLoc,
      log.remarks
    ]);

    autoTable(doc, {
      head: [['DATE', 'MONTH', 'SIZE', 'GSM', 'IN', 'COMPANY', 'INVOICE', 'STORAGE LOC', 'REMARKS']],
      body: tableData,
      startY: 20,
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [30, 64, 175] }
    });

    const fileName = exportPeriod === 'current' 
      ? `Stock_In_Logs_${today}.pdf` 
      : `Stock_In_Logs_${exportStartDate}_to_${exportEndDate}.pdf`;
    doc.save(fileName);
  };

  const handleExportStockOutXLSX = () => {
    const today = new Date().toISOString().split('T')[0];
    const sourceData = exportPeriod === 'current' 
      ? stockOutLogs.filter(log => log.date === today)
      : stockOutLogs.filter(log => log.date >= exportStartDate && log.date <= exportEndDate);

    const data = sourceData.map(log => ({
      'DATE': log.date,
      'SIZE': log.size,
      'GSM': log.gsm,
      'OUT': log.out,
      'UNIT': log.unit,
      'ITEM CODE': log.itemCode,
      'WORK NAME': log.workName,
      'CUT SIZE': log.cutSize,
      'SHEETS': log.sheets,
      'STATUS': log.status,
      'DELIVERY DATE': log.deliveryDate,
      'VEHICLE': log.vehicle,
      'LOCATION': log.location,
      'REMARKS': log.remarks
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    const fileName = exportPeriod === 'current' 
      ? `Stock_Out_Logs_${today}.xlsx` 
      : `Stock_Out_Logs_${exportStartDate}_to_${exportEndDate}.xlsx`;
    XLSX.utils.book_append_sheet(wb, ws, "Stock Out Logs");
    XLSX.writeFile(wb, fileName);
  };

  const handleExportStockOutPDF = () => {
    const today = new Date().toISOString().split('T')[0];
    const sourceData = exportPeriod === 'current' 
      ? stockOutLogs.filter(log => log.date === today)
      : stockOutLogs.filter(log => log.date >= exportStartDate && log.date <= exportEndDate);

    const doc = new jsPDF('l', 'mm', 'a4');
    doc.setFontSize(18);
    const title = exportPeriod === 'current' 
      ? `STOCK OUT LOGS (${formatDate(today)})` 
      : `STOCK OUT LOGS (${formatDate(exportStartDate)} to ${formatDate(exportEndDate)})`;
    doc.text(title, 14, 15);
    
    const tableData = sourceData.map(log => [
      log.date,
      log.size,
      log.gsm,
      log.out,
      log.unit,
      log.itemCode,
      log.workName,
      log.cutSize,
      log.sheets,
      log.status,
      log.deliveryDate,
      log.vehicle,
      log.location,
      log.remarks
    ]);

    autoTable(doc, {
      head: [['DATE', 'SIZE', 'GSM', 'OUT', 'UNIT', 'ITEM CODE', 'WORK NAME', 'CUT SIZE', 'SHEETS', 'STATUS', 'DELIVERY DATE', 'VEHICLE', 'LOCATION', 'REMARKS']],
      body: tableData,
      startY: 20,
      theme: 'grid',
      styles: { fontSize: 7 },
      headStyles: { fillColor: [139, 26, 26] }
    });

    const fileName = exportPeriod === 'current' 
      ? `Stock_Out_Logs_${today}.pdf` 
      : `Stock_Out_Logs_${exportStartDate}_to_${exportEndDate}.pdf`;
    doc.save(fileName);
  };

  const handleExportPendingWorksXLSX = () => {
    const today = new Date().toISOString().split('T')[0];
    const sourceData = exportPeriod === 'current' 
      ? pendingWorks.filter(work => work.date === today)
      : pendingWorks.filter(work => work.date >= exportStartDate && work.date <= exportEndDate);

    const data = sourceData.map(work => ({
      'DATE': work.date,
      'SIZE': work.size,
      'GSM': work.gsm,
      'QTY': work.qty,
      'COMPANY': work.company,
      'ITEM CODE': work.itemCode,
      'WORK NAME': work.workName,
      'CUT SIZE': work.cutSize,
      'SHEETS': work.sheets,
      'PRIORITY': work.priority,
      'STATUS': work.status,
      'REMARKS': work.remarks
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    const fileName = exportPeriod === 'current' 
      ? `Pending_Works_${today}.xlsx` 
      : `Pending_Works_${exportStartDate}_to_${exportEndDate}.xlsx`;
    XLSX.utils.book_append_sheet(wb, ws, "Pending Works");
    XLSX.writeFile(wb, fileName);
  };

  const handleExportPendingWorksPDF = () => {
    const today = new Date().toISOString().split('T')[0];
    const sourceData = exportPeriod === 'current' 
      ? pendingWorks.filter(work => work.date === today)
      : pendingWorks.filter(work => work.date >= exportStartDate && work.date <= exportEndDate);

    const doc = new jsPDF('l', 'mm', 'a4');
    doc.setFontSize(18);
    const title = exportPeriod === 'current' 
      ? `PENDING WORKS (${formatDate(today)})` 
      : `PENDING WORKS (${formatDate(exportStartDate)} to ${formatDate(exportEndDate)})`;
    doc.text(title, 14, 15);
    
    const tableData = sourceData.map(work => [
      work.date,
      work.size,
      work.gsm,
      work.qty,
      work.company,
      work.itemCode,
      work.workName,
      work.cutSize,
      work.sheets,
      work.priority,
      work.status,
      work.remarks
    ]);

    autoTable(doc, {
      head: [['DATE', 'SIZE', 'GSM', 'QTY', 'COMPANY', 'ITEM CODE', 'WORK NAME', 'CUT SIZE', 'SHEETS', 'PRIORITY', 'STATUS', 'REMARKS']],
      body: tableData,
      startY: 20,
      theme: 'grid',
      styles: { fontSize: 8 },
      headStyles: { fillColor: [242, 101, 34] }
    });

    const fileName = exportPeriod === 'current' 
      ? `Pending_Works_${today}.pdf` 
      : `Pending_Works_${exportStartDate}_to_${exportEndDate}.pdf`;
    doc.save(fileName);
  };

  const handleExportReorderAlertXLSX = () => {
    const alertsQueryLower = (searchAlertsQuery || '').toLowerCase();
    const alertsData = inventory.flatMap(section => 
      section.subSections.flatMap(sub => 
        sub.items.filter(item => 
          item.isLow && (
            (item.size || '').toLowerCase().includes(alertsQueryLower) ||
            (item.gsm?.toString() || '').toLowerCase().includes(alertsQueryLower)
          )
        ).map(item => {
          const key = `${item.size}-${item.gsm}`;
          const tracking = reorderDrafts[key] || {};
          return {
            'SIZE': item.size,
            'GSM': item.gsm,
            'MIN': item.minQuantity || 500,
            'CURR': item.stock,
            'SHORT': (item.minQuantity || 500) - item.stock,
            'COMPANY': tracking.company || '',
            'ORD QTY': tracking.ordQty || '',
            'ORD DATE': tracking.ordDate || '',
            'EXP DELIVERY': tracking.expDelivery || '',
            'STATUS': tracking.status || 'Pending',
            'REMARKS': tracking.remarks || ''
          };
        })
      )
    );

    if (alertsData.length === 0) {
      toast.error("No reorder alerts to export.");
      return;
    }

    const ws = XLSX.utils.json_to_sheet(alertsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Reorder Alerts");
    XLSX.writeFile(wb, "Reorder_Alerts.xlsx");
  };

  const handleExportReorderAlertPDF = () => {
    const alertsQueryLower = (searchAlertsQuery || '').toLowerCase();
    const alertsData = inventory.flatMap(section => 
      section.subSections.flatMap(sub => 
        sub.items.filter(item => 
          item.isLow && (
            (item.size || '').toLowerCase().includes(alertsQueryLower) ||
            (item.gsm?.toString() || '').toLowerCase().includes(alertsQueryLower)
          )
        ).map(item => {
          const key = `${item.size}-${item.gsm}`;
          const tracking = reorderDrafts[key] || {};
          return [
            item.size,
            item.gsm,
            item.minQuantity || 500,
            item.stock,
            (item.minQuantity || 500) - item.stock,
            tracking.company || '',
            tracking.ordQty || '',
            tracking.ordDate || '',
            tracking.expDelivery || '',
            tracking.status || 'Pending',
            tracking.remarks || ''
          ];
        })
      )
    );

    if (alertsData.length === 0) {
      toast.error("No reorder alerts to export.");
      return;
    }

    const doc = new jsPDF('l', 'mm', 'a4');
    doc.setFontSize(18);
    doc.text("REORDER ALERTS", 14, 15);

    autoTable(doc, {
      head: [['SIZE', 'GSM', 'MIN', 'CURR', 'SHORT', 'COMPANY', 'ORD QTY', 'ORD DATE', 'EXP DELIVERY', 'STATUS', 'REMARKS']],
      body: alertsData,
      startY: 20,
      theme: 'grid',
      styles: { fontSize: 7 },
      headStyles: { fillColor: [211, 47, 47] }
    });

    doc.save("Reorder_Alerts.pdf");
  };

  const handleExportDemandForecastXLSX = () => {
    exportForecastEngineToXLSX(stockOutLogs, inventory, forecastMonth, forecastYear);
  };

  const handleExportDemandForecastPDF = () => {
    exportForecastEngineToPDF(stockOutLogs, inventory, forecastMonth, forecastYear);
  };

  const currentSelectedEntry = selectedQuickTrackerItem ? (() => {
    const section = inventory.find(s => s.title === selectedQuickTrackerItem.sectionTitle);
    const sub = section?.subSections.find(ss => ss.title === selectedQuickTrackerItem.subTitle);
    const item = sub?.items.find(i => i.size === selectedQuickTrackerItem.item.size && i.gsm === selectedQuickTrackerItem.item.gsm);
    return item ? { ...selectedQuickTrackerItem, item } : null;
  })() : null;

  return (
    <ErrorBoundary>
      {/* Notifications Toast - Restricted to Admin Panel */}
      {activeTab === 'Admin Panel' && (
        <div className="fixed bottom-6 right-6 z-[100] space-y-3 pointer-events-none">
          <AnimatePresence>
            {notifications.map((notification) => (
              <motion.div
                key={notification.id}
                initial={{ opacity: 0, x: 50, scale: 0.9 }}
                animate={{ opacity: 1, x: 0, scale: 1 }}
                exit={{ opacity: 0, x: 20, scale: 0.9 }}
                onClick={() => {
                  if (notification.message.includes('registration')) {
                    setActiveTab('Admin Panel');
                    setAdminTab('Approval');
                  }
                }}
                className={cn(
                  "pointer-events-auto px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 min-w-[300px] border backdrop-blur-md cursor-pointer",
                  notification.type === 'info' ? "bg-blue-600/90 text-white border-blue-400" :
                  notification.type === 'success' ? "bg-emerald-600/90 text-white border-emerald-400" :
                  "bg-amber-600/90 text-white border-amber-400"
                )}
              >
                <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
                  <Bell size={20} />
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold tracking-tight">{notification.message}</p>
                  <p className="text-[10px] opacity-70 font-bold uppercase tracking-widest">System Alert</p>
                </div>
                <button 
                  onClick={() => setNotifications(prev => prev.filter(n => n.id !== notification.id))}
                  className="p-1 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X size={16} />
                </button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      <Toaster position="top-right" richColors />
      
      {/* Confirm Modal */}
      <AnimatePresence>
        {confirmModal.isOpen && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-100"
            >
              <div className="p-8">
                <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mb-6">
                  <AlertTriangle className="text-amber-500" size={32} />
                </div>
                <h3 className="text-2xl font-black text-slate-800 mb-2 uppercase tracking-tight">{confirmModal.title}</h3>
                <p className="text-slate-500 leading-relaxed mb-8">{confirmModal.message}</p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setConfirmModal(prev => ({ ...prev, isOpen: false }))}
                    className="flex-1 p-4 bg-slate-100 text-slate-600 rounded-xl font-black uppercase tracking-wider hover:bg-slate-200 transition-all"
                  >
                    CANCEL
                  </button>
                  <button
                    onClick={() => {
                      confirmModal.onConfirm();
                      setConfirmModal(prev => ({ ...prev, isOpen: false }));
                    }}
                    className="flex-1 p-4 bg-rose-600 text-white rounded-xl font-black uppercase tracking-wider hover:bg-rose-700 transition-all shadow-lg shadow-rose-500/25"
                  >
                    CONFIRM
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {!isAuthenticated ? (
      <LoginPage
        onLogin={(role: string, name: string = 'System User', pages: string[] = [], userId?: string) => { 
          setIsAuthenticated(true); 
          setUserRole(role); 
          setUserName(name);
          setUserPages([...pages, 'Change Password']);
          setCurrentUserId(userId || null);
          setActiveTab('Dashboard');
        }}
        onRegister={async (username, password) => {
          try {
            await addDoc(collection(db, 'registrations'), {
              username,
              password,
              status: 'Pending',
              type: 'User Registration',
              details: `New user registration: ${username}`,
              timestamp: Timestamp.now(),
              pageAccess: roles[0]?.name || 'All'
            });
            logAction(`New user registration request: ${username}`);
          } catch (error) {
            handleFirestoreError(error, OperationType.CREATE, 'registrations');
          }
        }}
        staffs={staffs}
      />
    ) : (
      <div className="flex h-screen bg-[#f8fafc] font-sans text-slate-900 overflow-hidden relative">
      {/* Mobile Sidebar Overlay */}
      <AnimatePresence>
        {isSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 w-64 bg-[#0f2a43] flex flex-col shrink-0 z-50 transition-transform duration-300 lg:relative lg:translate-x-0",
        isSidebarOpen ? "translate-x-0" : "-translate-x-full"
      )}>
        <div className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-white rounded-lg flex items-center justify-center text-[#0f2a43] font-bold">
              EP
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">ENERPACK</h1>
          </div>
          <button 
            onClick={() => setIsSidebarOpen(false)}
            className="lg:hidden text-slate-400 hover:text-white"
          >
            <X size={20} />
          </button>
        </div>

        <div className="px-4 py-4 flex items-center gap-3 border-b border-slate-700/50 mb-4">
          <div className="w-10 h-10 rounded-full bg-slate-700 flex items-center justify-center text-white">
            <User size={20} />
          </div>
          <div>
            <p className="text-sm font-bold text-white">{userName}</p>
            <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">
              {roles.find(r => (r.id || '').toLowerCase() === (userRole || '').toLowerCase())?.name || userRole}
            </p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto custom-scrollbar">
          {hasPermission('dashboard') && (
            <>
              <SectionHeader label="GENERAL" />
              <SidebarItem 
                icon={LayoutDashboard} 
                label="Dashboard" 
                active={activeTab === 'Dashboard'} 
                onClick={() => { setActiveTab('Dashboard'); setIsSidebarOpen(false); }} 
              />
            </>
          )}

          {hasPermission('inventory') && (
            <>
              <SectionHeader label="INVENTORY" />
              <SidebarItem 
                icon={Package} 
                label="Full Inventory" 
                active={activeTab === 'Full Inventory'} 
                onClick={() => { setActiveTab('Full Inventory'); setIsSidebarOpen(false); }} 
              />
              <SidebarItem 
                icon={Search} 
                label="Quick Tracker" 
                active={activeTab === 'Quick Tracker'} 
                onClick={() => { setActiveTab('Quick Tracker'); setIsSidebarOpen(false); }} 
              />
            </>
          )}

          {hasPermission('movement') && (
            <>
              <SectionHeader label="MOVEMENT" />
              <SidebarItem 
                icon={LogIn} 
                label="Stock In Logs" 
                active={activeTab === 'Stock In Logs'} 
                onClick={() => { setActiveTab('Stock In Logs'); setIsSidebarOpen(false); }} 
              />
              <SidebarItem 
                icon={LogOutIcon} 
                label="Stock Out Logs" 
                active={activeTab === 'Stock Out Logs'}
                onClick={() => { setActiveTab('Stock Out Logs'); setIsSidebarOpen(false); }}
              />
              <SidebarItem 
                icon={Clock} 
                label="Pending Works" 
                active={activeTab === 'Pending Works'} 
                onClick={() => { setActiveTab('Pending Works'); setIsSidebarOpen(false); }} 
              />
            </>
          )}

          {hasPermission('planning') && (
            <>
              <SectionHeader label="PLANNING" />
              <SidebarItem 
                icon={Bell} 
                label="Reorder Alerts" 
                active={activeTab === 'Reorder Alerts'} 
                onClick={() => { setActiveTab('Reorder Alerts'); setIsSidebarOpen(false); }} 
              />
              <SidebarItem 
                icon={History} 
                label="Reorder History" 
                active={activeTab === 'Reorder History'}
                onClick={() => { setActiveTab('Reorder History'); setIsSidebarOpen(false); }}
              />
              <SidebarItem 
                icon={TrendingUp} 
                label="Demand Forecast" 
                active={activeTab === 'Demand Forecast'}
                onClick={() => { setActiveTab('Demand Forecast'); setIsSidebarOpen(false); }}
              />
            </>
          )}

          {hasPermission('tools') && (
            <>
              <SectionHeader label="TOOLS" />
              <SidebarItem 
                icon={Calculator} 
                label="Calculator" 
                active={activeTab === 'Calculator'}
                onClick={() => { setActiveTab('Calculator'); setIsSidebarOpen(false); }}
              />
              <SidebarItem 
                icon={FileText} 
                label="Job Card Generator" 
                active={activeTab === 'Job Card Generator'}
                onClick={() => { setActiveTab('Job Card Generator'); setIsSidebarOpen(false); }}
              />
              <SidebarItem 
                icon={ClipboardList} 
                label="Work Order Creator" 
                active={activeTab === 'Work Order Creator'}
                onClick={() => { setActiveTab('Work Order Creator'); setIsSidebarOpen(false); }}
              />
            </>
          )}

          {(userRole === 'Admin' || userRole === 'Editor') && currentUserId && (
            <>
              <SectionHeader label="SYSTEM" />
              {userRole === 'Admin' && (
                <SidebarItem 
                  icon={Settings} 
                  label="Admin Control" 
                  active={activeTab === 'Admin Panel'}
                  onClick={() => { setActiveTab('Admin Panel'); setIsSidebarOpen(false); }}
                  badge={approvals.filter(a => a.type === 'User Registration' && a.status === 'Pending').length}
                />
              )}
              <SidebarItem 
                icon={Shield} 
                label="Change Password" 
                active={activeTab === 'Change Password'}
                onClick={() => { setActiveTab('Change Password'); setIsSidebarOpen(false); }}
              />
            </>
          )}
        </nav>

        <div className="p-4 mt-auto border-t border-slate-700/50 space-y-3">
          <PWAInstallButton className="w-full justify-center" />
          <button 
            onClick={handleLogout} 
            className="flex items-center gap-3 text-rose-400 hover:text-rose-300 transition-colors text-sm font-bold uppercase tracking-widest w-full px-2"
          >
            {currentUserId ? (
              <>
                <LogOutIcon size={18} />
                LOG OUT
              </>
            ) : (
              <>
                <LogIn size={18} />
                LOGIN
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Mobile Header */}
        <header className="lg:hidden h-16 bg-white border-b border-slate-200 flex items-center justify-between px-3 sm:px-4 shrink-0 z-30">
          <div className="flex items-center gap-2.5">
            <button 
              onClick={() => setIsSidebarOpen(true)}
              className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl active:scale-95 transition"
              aria-label="Open Navigation Menu"
            >
              <Menu size={22} />
            </button>
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-[#0f2a43] rounded-lg flex items-center justify-center text-white font-black text-xs shadow-sm">
                EP
              </div>
              <div>
                <span className="font-extrabold text-slate-900 tracking-tight text-sm">ENERPACK</span>
                <span className="hidden xs:inline-block text-[9px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded ml-1.5 uppercase">v2.5</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <PWAInstallButton variant="compact" />
            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer active:scale-95"
              title="Refresh all data"
            >
              <RefreshCw size={17} className={cn("text-slate-500", isRefreshing && "animate-spin text-blue-600")} />
            </button>
            <div className="w-7 h-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 text-xs font-bold">
              <User size={14} />
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-3 sm:p-4 md:p-6 pb-20 lg:pb-6 custom-scrollbar">
        <AnimatePresence initial={false}>
          {activeTab === 'Dashboard' && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              {/* Dashboard Header */}
              <div className="bg-white p-3 sm:p-4 rounded-2xl shadow-xs border border-slate-200 mb-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
                <div>
                  <h2 className="text-slate-800 font-bold text-sm sm:text-base tracking-tight uppercase">WELCOME {userName}</h2>
                </div>
                <div className="flex items-center gap-2 w-full md:w-auto justify-end flex-wrap">
                  <button
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                    className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded-lg border border-slate-200 flex items-center gap-1.5 transition-all cursor-pointer shadow-xs"
                    title="Refresh all data"
                  >
                    <RefreshCw size={13} className={cn("text-slate-600", isRefreshing && "animate-spin text-blue-600")} />
                    <span className="text-[10px] font-bold uppercase tracking-wider">{isRefreshing ? 'Refreshing...' : 'Refresh'}</span>
                  </button>
                  {hasPermission('admin') && (
                    <button 
                      onClick={() => {
                        setActiveTab('Admin Panel');
                        setAdminTab('Approval');
                      }}
                      className="relative p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all border border-slate-200 cursor-pointer"
                      title="Pending Approvals"
                    >
                      <Bell size={18} />
                      {approvals.filter(a => a.type === 'User Registration' && a.status === 'Pending').length > 0 && (
                        <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-rose-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                          {approvals.filter(a => a.type === 'User Registration' && a.status === 'Pending').length}
                        </span>
                      )}
                    </button>
                  )}
                  <div className="px-2.5 py-1.5 bg-slate-50 rounded-lg border border-slate-200 flex items-center gap-1.5">
                    <Clock size={13} className="text-slate-400" />
                    <span className="text-[10px] font-bold text-slate-600 uppercase tracking-wider">{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</span>
                  </div>
                </div>
              </div>

              {/* Pending Approvals Alert */}
              {hasPermission('admin') && approvals.filter(a => a.type === 'User Registration' && a.status === 'Pending').length > 0 && (
                <motion.div 
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-blue-50 border border-blue-200 p-6 rounded-[32px] flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-600 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-blue-600/20">
                      <User size={24} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-blue-900 tracking-tight uppercase">New Registration Requests</h3>
                      <p className="text-sm text-blue-700 font-medium">There are {approvals.filter(a => a.type === 'User Registration' && a.status === 'Pending').length} new user registration requests waiting for your approval.</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      setActiveTab('Admin Panel');
                      setAdminTab('Approval');
                    }}
                    className="w-full md:w-auto bg-blue-600 text-white px-8 py-3 rounded-2xl font-bold text-sm uppercase tracking-widest hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20"
                  >
                    Review Now
                  </button>
                </motion.div>
              )}

              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard 
                  label="Active SKUs" 
                  value={totalSkus.toLocaleString()} 
                  icon={Box} 
                  iconBg="bg-emerald-50" 
                />
                <StatCard 
                  label="Total Assets" 
                  value={totalStock.toLocaleString()} 
                  icon={Layers} 
                  iconBg="bg-blue-50" 
                />
                <StatCard 
                  label="Volume (MTD)" 
                  value={volumeMTD.toLocaleString()} 
                  trend="5.2%" 
                  icon={Activity} 
                  iconBg="bg-indigo-50" 
                />
                <StatCard 
                  label="Low Stock" 
                  value={lowStockCount.toLocaleString()} 
                  status={lowStockCount > 0 ? "Action Needed" : "All Good"} 
                  icon={AlertCircle} 
                  iconBg="bg-rose-50" 
                />
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-white p-6 rounded-3xl shadow-sm border border-slate-400">
                  <div className="flex items-center justify-between mb-8">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest">Global Movement Patterns</h3>
                    <div className="px-3 py-1 bg-slate-100 rounded-full text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                      H2 Analytics
                    </div>
                  </div>
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={dashboardMovementData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis 
                          dataKey="name" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fontWeight: 600, fill: '#94a3b8' }}
                          dy={10}
                        />
                        <YAxis hide />
                        <Tooltip 
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Line 
                          type="monotone" 
                          dataKey="value" 
                          stroke="#3b82f6" 
                          strokeWidth={3} 
                          dot={{ r: 4, fill: '#3b82f6', strokeWidth: 2, stroke: '#fff' }}
                          activeDot={{ r: 6, strokeWidth: 0 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-400">
                  <div className="flex items-center justify-between mb-8">
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest">Distribution</h3>
                    <button className="text-slate-400 hover:text-slate-600">
                      <Settings size={16} />
                    </button>
                  </div>
                  <div className="h-[200px] relative">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={dashboardDistributionData}
                          cx="50%"
                          cy="50%"
                          innerRadius={60}
                          outerRadius={80}
                          paddingAngle={5}
                          dataKey="value"
                        >
                          {dashboardDistributionData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-2xl font-bold text-slate-800">{inventory.length}</span>
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sections</span>
                    </div>
                  </div>
                  <div className="mt-8 space-y-3">
                    {dashboardDistributionData.map((item) => (
                      <div key={item.name} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }} />
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{item.name}</span>
                        </div>
                        <span className="text-xs font-bold text-slate-800">{item.value}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Top Moving Items 30-Day Trend */}
              <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-400">
                <div className="flex items-center justify-between mb-8">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest">Top Moving Items (30 Days)</h3>
                  <div className="px-3 py-1 bg-slate-100 rounded-full text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                    Stock Trend
                  </div>
                </div>
                <div className="h-[350px] w-full">
                  {topItemsStockData.topItems.length === 0 ? (
                    <div className="flex items-center justify-center h-full text-slate-400 text-xs font-bold uppercase tracking-widest">
                      No Data Available
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={topItemsStockData.chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis 
                          dataKey="date" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fontWeight: 600, fill: '#94a3b8' }}
                          dy={10}
                        />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 10, fontWeight: 600, fill: '#94a3b8' }}
                          dx={-10}
                        />
                        <Tooltip 
                          contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                        />
                        <Legend wrapperStyle={{ paddingTop: '20px', fontSize: '12px', fontWeight: 600 }} />
                        {topItemsStockData.topItems.map((item, idx) => {
                          const colors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];
                          const color = colors[idx % colors.length];
                          return (
                            <Line 
                              key={item}
                              type="monotone" 
                              dataKey={item} 
                              name={item.toUpperCase()}
                              stroke={color} 
                              strokeWidth={3} 
                              dot={false}
                              activeDot={{ r: 6, strokeWidth: 0, fill: color }}
                            />
                          );
                        })}
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Bottom Section - High Velocity */}
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white p-6 rounded-3xl shadow-sm border border-slate-200">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="text-blue-500" size={18} />
                    <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest">High Velocity Inventory (Top Moving Sizes)</h3>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Month:</span>
                      <select 
                        value={velocityMonth} 
                        onChange={(e) => setVelocityMonth(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
                      >
                        <option value="All">All Months</option>
                        <option value="January">January</option>
                        <option value="February">February</option>
                        <option value="March">March</option>
                        <option value="April">April</option>
                        <option value="May">May</option>
                        <option value="June">June</option>
                        <option value="July">July</option>
                        <option value="August">August</option>
                        <option value="September">September</option>
                        <option value="October">October</option>
                        <option value="November">November</option>
                        <option value="December">December</option>
                      </select>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Year:</span>
                      <select 
                        value={velocityYear} 
                        onChange={(e) => setVelocityYear(e.target.value)}
                        className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5 text-xs font-bold text-slate-700 outline-none"
                      >
                        <option value="All">All Years</option>
                        <option value="2024">2024</option>
                        <option value="2025">2025</option>
                        <option value="2026">2026</option>
                        <option value="2027">2027</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* 280 Single */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-400">
                  <div className="flex items-center gap-2 mb-6">
                    <TrendingUp className="text-blue-500" size={16} />
                    <h3 className="text-[10px] font-bold text-slate-800 uppercase tracking-widest">Top 5 - 280 Single</h3>
                  </div>

                <div className="space-y-6">
                  {velocity280Single.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-[10px] font-bold uppercase tracking-widest">No 280 Single Data</div>
                  ) : (
                    velocity280Single.map((item) => (
                      <div key={item.name}>
                        <div className="flex justify-between mb-2">
                          <span className="text-[10px] font-bold text-slate-800 uppercase tracking-widest">{item.name}</span>
                          <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">{item.value} Units</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${(item.value / item.max) * 100}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className="h-full bg-blue-600"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
                </div>

                {/* 280 Double */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-400">
                  <div className="flex items-center gap-2 mb-6">
                    <TrendingUp className="text-blue-500" size={16} />
                    <h3 className="text-[10px] font-bold text-slate-800 uppercase tracking-widest">Top 5 - 280 Double</h3>
                  </div>

                <div className="space-y-6">
                  {velocity280Double.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-[10px] font-bold uppercase tracking-widest">No 280 Double Data</div>
                  ) : (
                    velocity280Double.map((item) => (
                      <div key={item.name}>
                        <div className="flex justify-between mb-2">
                          <span className="text-[10px] font-bold text-slate-800 uppercase tracking-widest">{item.name}</span>
                          <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">{item.value} Units</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${(item.value / item.max) * 100}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className="h-full bg-blue-600"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
                </div>

                {/* 200 Double */}
                <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-400">
                  <div className="flex items-center gap-2 mb-6">
                    <TrendingUp className="text-blue-500" size={16} />
                    <h3 className="text-[10px] font-bold text-slate-800 uppercase tracking-widest">Top 5 - 200 Double</h3>
                  </div>

                <div className="space-y-6">
                  {velocity200Double.length === 0 ? (
                    <div className="text-center py-8 text-slate-400 text-[10px] font-bold uppercase tracking-widest">No 200 Double Data</div>
                  ) : (
                    velocity200Double.map((item) => (
                      <div key={item.name}>
                        <div className="flex justify-between mb-2">
                          <span className="text-[10px] font-bold text-slate-800 uppercase tracking-widest">{item.name}</span>
                          <span className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">{item.value} Units</span>
                        </div>
                        <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                          <motion.div 
                            initial={{ width: 0 }}
                            animate={{ width: `${(item.value / item.max) * 100}%` }}
                            transition={{ duration: 1, ease: "easeOut" }}
                            className="h-full bg-blue-600"
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
                </div>

              </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'Calculator' && (
            <motion.div
              key="calculator"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              {/* Header */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 lg:gap-4 mb-2 lg:mb-8">
                <div className="flex items-center gap-3 lg:gap-4">
                  <button onClick={() => setActiveTab('Dashboard')} className="p-1.5 lg:p-2 bg-white rounded-xl border border-slate-200">
                    <ArrowLeft size={18} />
                  </button>
                  <h2 className="text-lg lg:text-xl font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
                    <Calculator size={18} /> CALCULATOR
                  </h2>
                </div>
                <button onClick={() => setCalcInputs({ gsm: '280', width: '60', length: '100', quantity: '1000' })} className="w-full sm:w-auto px-4 lg:px-6 py-1.5 lg:py-2 bg-slate-800 text-white rounded-xl font-bold uppercase tracking-widest flex items-center justify-center gap-2 text-xs lg:text-sm">
                  <RotateCcw size={14} /> RESET
                </button>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 lg:gap-8">
                {/* Inputs Panel */}
                <div className="bg-white p-3 lg:p-8 rounded-2xl lg:rounded-3xl shadow-sm border border-slate-200">
                  <div className="flex items-center justify-between mb-2 lg:mb-8">
                    <h3 className="text-sm lg:text-lg font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
                      <Move size={18} className="text-blue-500" /> INPUTS
                    </h3>
                    <Info size={16} className="text-slate-400" />
                  </div>
                  
                  <div className="space-y-2 lg:space-y-6">
                    {/* GSM */}
                    <div>
                      <label className="text-[9px] lg:text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 lg:mb-2 block">GSM</label>
                      <div className="relative">
                        <input type="number" value={calcInputs.gsm} onChange={(e) => setCalcInputs({...calcInputs, gsm: e.target.value})} className="w-full p-2 lg:p-4 bg-slate-50 rounded-xl lg:rounded-2xl border border-slate-200 font-bold text-base lg:text-lg" />
                        <span className="absolute right-3 lg:right-4 top-1/2 -translate-y-1/2 text-[9px] lg:text-[10px] font-bold text-slate-400 bg-white px-1.5 lg:px-2 py-0.5 lg:py-1 rounded-lg border border-slate-200">GSM</span>
                      </div>
                    </div>
                    
                    {/* Width & Length */}
                    <div className="grid grid-cols-2 gap-2 lg:gap-4">
                      <div>
                        <label className="text-[9px] lg:text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 lg:mb-2 block">WIDTH</label>
                        <div className="relative">
                          <input type="number" value={calcInputs.width} onChange={(e) => setCalcInputs({...calcInputs, width: e.target.value})} className="w-full p-2 lg:p-4 bg-slate-50 rounded-xl lg:rounded-2xl border border-slate-200 font-bold text-base lg:text-lg" />
                          <span className="absolute right-3 lg:right-4 top-1/2 -translate-y-1/2 text-[9px] lg:text-[10px] font-bold text-slate-400 bg-white px-1.5 lg:px-2 py-0.5 lg:py-1 rounded-lg border border-slate-200">CM</span>
                        </div>
                      </div>
                      <div>
                        <label className="text-[9px] lg:text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 lg:mb-2 block">LENGTH</label>
                        <div className="relative">
                          <input type="number" value={calcInputs.length} onChange={(e) => setCalcInputs({...calcInputs, length: e.target.value})} className="w-full p-2 lg:p-4 bg-slate-50 rounded-xl lg:rounded-2xl border border-slate-200 font-bold text-base lg:text-lg" />
                          <span className="absolute right-3 lg:right-4 top-1/2 -translate-y-1/2 text-[9px] lg:text-[10px] font-bold text-slate-400 bg-white px-1.5 lg:px-2 py-0.5 lg:py-1 rounded-lg border border-slate-200">CM</span>
                        </div>
                      </div>
                    </div>

                    {/* Quantity */}
                    <div>
                      <label className="text-[9px] lg:text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1 lg:mb-2 block">QUANTITY</label>
                      <div className="relative">
                        <input type="number" value={calcInputs.quantity} onChange={(e) => setCalcInputs({...calcInputs, quantity: e.target.value})} className="w-full p-2 lg:p-4 bg-slate-50 rounded-xl lg:rounded-2xl border border-slate-200 font-bold text-base lg:text-lg" />
                        <span className="absolute right-3 lg:right-4 top-1/2 -translate-y-1/2 text-[9px] lg:text-[10px] font-bold text-slate-400 bg-white px-1.5 lg:px-2 py-0.5 lg:py-1 rounded-lg border border-slate-200">PCS</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Final Weight Panel */}
                <div className="bg-[#0f4c75] p-3 lg:p-8 rounded-2xl lg:rounded-3xl shadow-sm text-white flex flex-col">
                  <div className="text-center mb-2 lg:mb-8">
                    <p className="text-[9px] lg:text-[10px] font-bold text-blue-200 uppercase tracking-widest mb-1 lg:mb-2">FINAL WEIGHT</p>
                    <h1 className="text-3xl lg:text-7xl font-black">{((parseFloat(calcInputs.gsm) * parseFloat(calcInputs.width) * parseFloat(calcInputs.length) * parseFloat(calcInputs.quantity)) / 10000000).toLocaleString()} <span className="text-xl lg:text-4xl text-blue-300">KG</span></h1>
                  </div>
                  
                  <div className="h-1 lg:h-2 bg-blue-900 rounded-full mb-2 lg:mb-8 overflow-hidden">
                    <div className="h-full bg-blue-400 w-full"></div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2 lg:gap-4 mt-auto">
                    <div className="bg-[#1b6ca8] p-2 lg:p-4 rounded-xl lg:rounded-2xl text-center">
                      <p className="text-[9px] lg:text-[10px] font-bold text-blue-200 uppercase tracking-widest mb-0.5 lg:mb-1">SHEETS</p>
                      <p className="text-lg lg:text-2xl font-bold">{calcInputs.quantity}</p>
                    </div>
                    <div className="bg-[#1b6ca8] p-2 lg:p-4 rounded-xl lg:rounded-2xl text-center">
                      <p className="text-[9px] lg:text-[10px] font-bold text-blue-200 uppercase tracking-widest mb-0.5 lg:mb-1">AREA</p>
                      <p className="text-lg lg:text-2xl font-bold">{((parseFloat(calcInputs.width) * parseFloat(calcInputs.length)) / 10000).toFixed(2)} m²</p>
                    </div>
                  </div>
                  
                  <div className="mt-2 lg:mt-8 pt-2 lg:pt-6 border-t border-blue-900 flex justify-between items-center text-[8px] lg:text-[10px] font-bold text-blue-300 uppercase tracking-widest">
                    <span>VERIFIED OPERATIONS</span>
                    <span>V1.24.0</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'Full Inventory' && (
            <motion.div
              key="inventory"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex flex-col h-full"
            >
              {/* Inventory Header */}
              <div className="flex bg-white p-3 sm:p-4 rounded-2xl shadow-xs border border-slate-200 mb-4 flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-slate-800 font-bold text-sm sm:text-base tracking-tight uppercase">ENER PACK INVENTORY</h2>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Central Warehouse Terminal</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {isAdmin && (
                      <button 
                        onClick={() => setShowNewSkuForm(!showNewSkuForm)}
                        className={cn(
                          "lg:hidden flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer",
                          showNewSkuForm ? "bg-slate-800 text-white" : "bg-blue-600 text-white hover:bg-blue-700"
                        )}
                      >
                        {showNewSkuForm ? <Minus size={12} /> : <Plus size={12} />} {showNewSkuForm ? "CANCEL" : "NEW SKU"}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 flex-1 w-full lg:max-w-3xl">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
                    <input 
                      type="text" 
                      placeholder="Search SKU..." 
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl py-1.5 pl-9 pr-3 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <button 
                    onClick={() => setActiveTab('Work Order Creator')}
                    className="flex items-center justify-center gap-1 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-slate-800 text-white hover:bg-slate-700 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <FileText size={12} /> WORK ORDER
                  </button>
                  
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <button
                      onClick={handleRefresh}
                      disabled={isRefreshing}
                      className="flex items-center justify-center gap-1 bg-slate-100 hover:bg-slate-200 text-slate-700 px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer"
                      title="Refresh Inventory Data"
                    >
                      <RefreshCw size={12} className={cn("text-slate-600", isRefreshing && "animate-spin text-blue-600")} />
                      <span>{isRefreshing ? "SYNCING..." : "REFRESH"}</span>
                    </button>
                    <button 
                      onClick={() => setIsLowStockOnly(!isLowStockOnly)}
                      className={cn(
                        "flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors cursor-pointer",
                        isLowStockOnly ? "bg-rose-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      )}
                    >
                      <AlertCircle size={12} /> {isLowStockOnly ? "LOW STOCK" : "ALL STOCK"}
                    </button>
                    <button 
                      onClick={() => handleInitiateExport('xlsx')}
                      className="flex items-center justify-center gap-1 bg-slate-100 text-slate-600 px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      <FileSpreadsheet size={12} /> XLSX
                    </button>
                    <button 
                      onClick={() => handleInitiateExport('pdf')}
                      className="flex items-center justify-center gap-1 bg-slate-100 text-slate-600 px-2.5 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider hover:bg-slate-200 transition-colors cursor-pointer"
                    >
                      <FileText size={12} /> PDF
                    </button>
                    {isAdmin && (
                      <button 
                        onClick={() => setShowNewSkuForm(!showNewSkuForm)}
                        className={cn(
                          "hidden lg:flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider transition-colors whitespace-nowrap cursor-pointer",
                          showNewSkuForm ? "bg-slate-800 text-white" : "bg-blue-600 text-white hover:bg-blue-700"
                        )}
                      >
                        {showNewSkuForm ? <Minus size={12} /> : <Plus size={12} />} {showNewSkuForm ? "CANCEL" : "NEW SKU"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* New SKU Form (As per snap) */}
              <AnimatePresence>
                {showNewSkuForm && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="hidden lg:block overflow-hidden"
                  >
                    <div className="bg-white p-4 lg:p-6 rounded-3xl shadow-sm border border-dashed border-slate-400 mb-8">
                      <div className="flex flex-col lg:flex-row lg:items-end gap-4 lg:gap-6">
                        <div className="flex-1 space-y-2 w-full">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">SIZE</label>
                          <input 
                            type="text" 
                            value={newSkuSize}
                            onChange={(e) => setNewSkuSize(e.target.value)}
                            placeholder="Enter size..."
                            className="w-full bg-slate-50 border border-slate-400 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                          />
                        </div>
                        <div className="w-full lg:w-48 space-y-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">GSM</label>
                          <input 
                            type="text" 
                            value={newSkuGsm}
                            onChange={(e) => setNewSkuGsm(e.target.value)}
                            placeholder="Enter GSM..."
                            className="w-full bg-slate-50 border border-slate-400 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-bold"
                          />
                        </div>
                        <div className="w-full lg:w-48 space-y-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">INITIAL STOCK</label>
                          <input 
                            type="number" 
                            value={newSkuStock}
                            onChange={(e) => setNewSkuStock(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-400 rounded-xl px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 font-bold"
                          />
                        </div>
                        <button 
                          onClick={handleAddSku}
                          className="w-full lg:w-auto bg-blue-600 text-white px-8 py-3 rounded-xl text-[10px] font-bold uppercase tracking-widest hover:bg-blue-700 transition-colors shadow-lg shadow-blue-500/20"
                        >
                          ADD ITEM
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Inventory Grid Table */}
              <div className="overflow-auto custom-scrollbar flex-1">
                {inventory.map((section, idx) => {
                  const searchQueryLower = (searchQuery || '').toLowerCase();
                  const filteredSubSections = section.subSections.map(sub => ({
                    ...sub,
                    items: sub.items.filter(item => 
                      ((item.size || '').toLowerCase().includes(searchQueryLower) ||
                      (item.gsm?.toString() || '').toLowerCase().includes(searchQueryLower)) &&
                      (!isLowStockOnly || item.isLow)
                    )
                  })).filter(sub => sub.items.length > 0);

                  if (filteredSubSections.length === 0) return null;

                  return (
                    <React.Fragment key={section.title}>
                      <InventoryTableSection 
                        section={{ ...section, subSections: filteredSubSections }} 
                        onIncrement={handleIncrement}
                        onDecrement={handleDecrement}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                        canEdit={canEdit}
                      />
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Edit Modal */}
              <AnimatePresence>
                {editingItem && (
                  <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
                    >
                      <div className="px-6 py-4 bg-[#1e3a8a] flex items-center justify-between">
                        <h3 className="text-lg font-bold text-white">Edit Item Details</h3>
                        <button onClick={() => setEditingItem(null)} className="text-white/80 hover:text-white">
                          <X size={20} />
                        </button>
                      </div>
                      <div className="p-6 space-y-5">
                        <div className="space-y-1.5">
                          <label className="text-sm font-semibold text-slate-700">Size</label>
                          <input 
                            type="text" 
                            value={editingItem.item.size || ''}
                            onChange={(e) => setEditingItem({ ...editingItem, item: { ...editingItem.item, size: e.target.value } })}
                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-sm font-semibold text-slate-700">GSM / Section</label>
                          <select 
                            value={editingItem.item.gsm || ''}
                            onChange={(e) => setEditingItem({ ...editingItem, item: { ...editingItem.item, gsm: e.target.value } })}
                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          >
                            <option value="280">280</option>
                            <option value="250">250</option>
                            <option value="230">230</option>
                            <option value="200">200</option>
                            <option value="150">150</option>
                            <option value="130">130</option>
                            <option value="100">100</option>
                            <option value="140GYT">140GYT</option>
                          </select>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-sm font-bold text-rose-600">Minimum Quantity (Low Stock Alert)</label>
                          <input 
                            type="number" 
                            value={editingItem.item.minQuantity}
                            onChange={(e) => setEditingItem({ ...editingItem, item: { ...editingItem.item, minQuantity: parseInt(e.target.value) || 0 } })}
                            className="w-full bg-rose-50 border border-rose-200 rounded-xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-bold"
                          />
                          <p className="text-[10px] text-slate-400">Stock below this level will be highlighted red and listed in Reorder Page.</p>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-sm font-semibold text-slate-700">Remarks</label>
                          <textarea 
                            rows={3}
                            value={editingItem.item.remarks || ''}
                            onChange={(e) => setEditingItem({ ...editingItem, item: { ...editingItem.item, remarks: e.target.value } })}
                            className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none"
                          />
                        </div>
                        <div className="flex items-center justify-end gap-4 pt-2">
                          <button 
                            onClick={() => setEditingItem(null)}
                            className="px-6 py-2 text-sm font-bold text-slate-600 hover:text-slate-800 transition-colors"
                          >
                            Cancel
                          </button>
                          <button 
                            onClick={handleSaveEdit}
                            className="flex items-center gap-2 bg-[#1e3a8a] text-white px-6 py-2.5 rounded-lg text-sm font-bold hover:bg-blue-900 transition-all shadow-lg shadow-blue-500/20"
                          >
                            <Save size={18} />
                            Save Changes
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {/* Stock In Modal */}
              <AnimatePresence>
                {stockInItem && (
                  <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden"
                    >
                      <div className="px-8 py-5 bg-[#22c55e] flex items-center justify-between">
                        <h3 className="text-xl font-bold text-white tracking-tight">
                          STOCK IN - {stockInItem.item.size} ({stockInItem.item.gsm})
                        </h3>
                        <button onClick={() => setStockInItem(null)} className="text-white/80 hover:text-white transition-colors cursor-pointer">
                          <X size={24} />
                        </button>
                      </div>
                      
                      <div className="p-4 lg:p-8 space-y-4 lg:space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-6">
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Date</label>
                            <input 
                              type="date" 
                              value={stockInItem.formData.date || ''}
                              onChange={(e) => {
                                const date = new Date(e.target.value);
                                setStockInItem({
                                  ...stockInItem,
                                  formData: {
                                    ...stockInItem.formData,
                                    date: e.target.value,
                                    month: date.toLocaleString('default', { month: 'long' })
                                  }
                                });
                              }}
                              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Month</label>
                            <input 
                              type="text" 
                              value={stockInItem.formData.month}
                              readOnly
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-slate-500 focus:outline-none"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-6">
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Company (CAPS)</label>
                            <input 
                              type="text" 
                              placeholder="SREEPATHI"
                              value={stockInItem.formData.company || ''}
                              onChange={(e) => setStockInItem({
                                ...stockInItem,
                                formData: { ...stockInItem.formData, company: e.target.value.toUpperCase() }
                              })}
                              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Quantity (In)</label>
                            <input 
                              type="number" 
                              step="any"
                              placeholder="Enter quantity..."
                              value={stockInItem.formData.quantity || ''}
                              onChange={(e) => setStockInItem({
                                ...stockInItem,
                                formData: { ...stockInItem.formData, quantity: e.target.value }
                              })}
                              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all font-semibold"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-6">
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Invoice No</label>
                            <input 
                              type="text" 
                              value={stockInItem.formData.invoiceNo || ''}
                              onChange={(e) => setStockInItem({
                                ...stockInItem,
                                formData: { ...stockInItem.formData, invoiceNo: e.target.value }
                              })}
                              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                            />
                          </div>
                          <div className="space-y-2">
                            <label className="text-sm font-semibold text-slate-600">Storage Location (CAPS)</label>
                            <input 
                              type="text" 
                              value={stockInItem.formData.storageLocation || ''}
                              onChange={(e) => setStockInItem({
                                ...stockInItem,
                                formData: { ...stockInItem.formData, storageLocation: e.target.value.toUpperCase() }
                              })}
                              className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                            />
                          </div>
                        </div>

                        <div className="space-y-2">
                          <label className="text-sm font-semibold text-slate-600">Remarks</label>
                          <textarea 
                            rows={3}
                            value={stockInItem.formData.remarks || ''}
                            onChange={(e) => setStockInItem({
                              ...stockInItem,
                              formData: { ...stockInItem.formData, remarks: e.target.value }
                            })}
                            className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-3 text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all resize-none"
                          />
                        </div>

                        <div className="flex items-center justify-end gap-4 pt-4 border-t border-slate-100">
                          <button 
                            onClick={() => setStockInItem(null)}
                            className="px-8 py-3 text-sm font-bold text-slate-600 hover:text-slate-800 transition-colors cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button 
                            disabled={isProcessingStockIn}
                            onClick={handleConfirmStockIn}
                            className="flex items-center gap-2 bg-[#22c55e] text-white px-10 py-3.5 rounded-2xl text-sm font-black hover:bg-emerald-600 transition-all shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
                          >
                            {isProcessingStockIn ? (
                              <>
                                <Loader2 size={18} className="animate-spin" />
                                Processing...
                              </>
                            ) : (
                              <>
                                <Save size={18} />
                                Confirm
                              </>
                            )}
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>



              {/* Delete Confirmation Modal */}
              <AnimatePresence>
                {deletingItem && (
                  <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden"
                    >
                      <div className="p-8 text-center space-y-6">
                        <div className="w-20 h-20 bg-rose-50 rounded-full flex items-center justify-center mx-auto">
                          <Trash2 size={40} className="text-rose-500" />
                        </div>
                        
                        <div className="space-y-2">
                          <h3 className="text-xl font-bold text-slate-900">Delete SKU?</h3>
                          <p className="text-slate-500 text-sm leading-relaxed">
                            Are you sure you want to delete SKU <span className="font-bold text-slate-900">{deletingItem.size}</span>? This action cannot be undone.
                          </p>
                        </div>

                        <div className="flex flex-col gap-3 pt-2">
                          <button 
                            onClick={handleConfirmDelete}
                            className="w-full bg-rose-500 text-white py-4 rounded-2xl font-bold hover:bg-rose-600 transition-all shadow-lg shadow-rose-500/20"
                          >
                            Yes, Delete SKU
                          </button>
                          <button 
                            onClick={() => setDeletingItem(null)}
                            className="w-full bg-slate-100 text-slate-600 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-all"
                          >
                            No, Keep it
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>


            </motion.div>
          )}

          {activeTab === 'Quick Tracker' && (
            <motion.div
              key="quick-tracker"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="h-full flex flex-col"
            >
              {/* Header */}
              <div className="bg-[#0f2a43] mb-4 p-3 sm:p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 shadow-sm border border-slate-700/40">
                <div className="flex items-center gap-2.5 min-w-0">
                  <button 
                    onClick={() => setActiveTab('Dashboard')}
                    className="p-1.5 hover:bg-white/10 rounded-lg text-white transition-colors cursor-pointer shrink-0"
                    title="Back to Dashboard"
                  >
                    <ChevronRight className="rotate-180" size={18} />
                  </button>
                  <div className="flex items-center gap-2 min-w-0">
                    <Box className="text-blue-400 shrink-0" size={20} />
                    <div className="min-w-0">
                      <h2 className="text-xs sm:text-base font-bold text-white tracking-widest uppercase truncate">QUICK TRACKER</h2>
                      <p className="text-[9px] sm:text-[10px] text-blue-200 uppercase font-medium truncate">Stock Combiner & 2D Optimizer</p>
                    </div>
                  </div>
                </div>

                {/* Sub-view Switcher & Actions */}
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center p-0.5 bg-white/10 rounded-xl border border-white/10">
                    <button
                      onClick={() => setQuickTrackerViewMode('combiner')}
                      className={cn(
                        "flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-bold tracking-tight transition-all cursor-pointer",
                        quickTrackerViewMode === 'combiner' ? "bg-blue-500 text-white shadow-xs" : "text-blue-200 hover:text-white"
                      )}
                    >
                      <Zap size={13} />
                      <span>Combiner</span>
                    </button>
                    <button
                      onClick={() => setQuickTrackerViewMode('inout')}
                      className={cn(
                        "flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-bold tracking-tight transition-all cursor-pointer",
                        quickTrackerViewMode === 'inout' ? "bg-blue-500 text-white shadow-xs" : "text-blue-200 hover:text-white"
                      )}
                    >
                      <Clock size={13} />
                      <span>IN/OUT</span>
                    </button>
                  </div>
                  <button
                    onClick={handleRefresh}
                    disabled={isRefreshing}
                    className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 text-white px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] font-bold transition-all border border-white/10 cursor-pointer"
                    title="Refresh data from database"
                  >
                    <RefreshCw size={13} className={cn(isRefreshing && "animate-spin text-blue-300")} />
                    <span className="hidden sm:inline">{isRefreshing ? 'Syncing...' : 'Refresh'}</span>
                  </button>
                </div>
              </div>

              {quickTrackerViewMode === 'combiner' ? (
                <MasterStockCombiner 
                  inventory={inventory} 
                  isAdmin={isAdmin}
                  onNavigateToInventory={() => setActiveTab('Full Inventory')}
                  onReserveStock={async (stockId, size, gsm, sheets) => {
                    try {
                      const ok = await updateStockByGlobal(size, gsm, -sheets);
                      if (ok) {
                        await logAction(`Reserved ${sheets} sheets of ${size} (${gsm} GSM) for cutting plan (${stockId})`);
                        return true;
                      }
                      return false;
                    } catch (e) {
                      console.error(e);
                      return false;
                    }
                  }}
                />
              ) : (
                <div className="flex flex-col lg:grid lg:grid-cols-12 gap-8 flex-1 min-h-0">
                {/* Left Column: Search & Selection */}
                <div className="lg:col-span-4 flex flex-col gap-6 min-h-0">
                  <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col min-h-0">
                    <div className="relative mb-6">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                      <input 
                        type="text" 
                        placeholder="Search Size or GSM..."
                        value={quickTrackerSearch}
                        onChange={(e) => setQuickTrackerSearch(e.target.value)}
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl pl-12 pr-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      />
                    </div>

                    <div className="flex-1 overflow-y-auto custom-scrollbar space-y-3 pr-2">
                      {inventory.flatMap(section => 
                        section.subSections.flatMap(sub => 
                          sub.items.map(item => ({ sectionTitle: section.title, subTitle: sub.title, item }))
                        )
                      ).filter(entry => {
                        const qtSearchLower = (quickTrackerSearch || '').toLowerCase();
                        return (
                          (entry.item.size || '').toLowerCase().includes(qtSearchLower) ||
                          (entry.item.gsm?.toString() || '').toLowerCase().includes(qtSearchLower)
                        );
                      }).map((entry, idx) => (
                        <button
                          key={`${entry.item.size}-${entry.item.gsm}-${idx}`}
                          onClick={() => setSelectedQuickTrackerItem(entry)}
                          className={cn(
                            "w-full flex items-center justify-between p-4 rounded-2xl border transition-all text-left",
                            selectedQuickTrackerItem?.item.size === entry.item.size && selectedQuickTrackerItem?.item.gsm === entry.item.gsm
                              ? "bg-blue-50 border-blue-500 shadow-sm"
                              : "bg-white border-slate-100 hover:border-slate-300"
                          )}
                        >
                          <div>
                            <p className="font-bold text-slate-900">{entry.item.size}</p>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{entry.item.gsm} GSM</p>
                          </div>
                          <ChevronRight size={16} className={selectedQuickTrackerItem?.item.size === entry.item.size ? "text-blue-500" : "text-slate-300"} />
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Stock Available Card */}
                  {currentSelectedEntry && (
                    <div className="bg-[#0f2a43] p-8 rounded-3xl shadow-xl relative overflow-hidden">
                      <div className="relative z-10">
                        <p className="text-[10px] font-bold text-blue-300 uppercase tracking-widest mb-2">STOCK AVAILABLE</p>
                        <div className="flex items-baseline gap-2">
                          <h3 className="text-5xl font-bold text-white">{currentSelectedEntry.item.stock}</h3>
                          <span className="text-xs font-bold text-blue-300 uppercase">UNITS</span>
                        </div>
                        
                        <div className="mt-8 bg-white/10 backdrop-blur-md rounded-2xl p-4 border border-white/10 w-32">
                          <p className="text-[8px] font-bold text-blue-300 uppercase tracking-widest mb-1">STATUS</p>
                          <p className={cn(
                            "text-xs font-bold uppercase",
                            currentSelectedEntry.item.isLow ? "text-rose-400" : "text-emerald-400"
                          )}>
                            {currentSelectedEntry.item.isLow ? "LOW STOCK" : "OK"}
                          </p>
                        </div>
                      </div>
                      <Activity className="absolute right-8 top-8 text-white/5" size={80} />
                    </div>
                  )}
                </div>

                {/* Right Column: Actions & History */}
                <div className="lg:col-span-8 flex flex-col gap-6 overflow-hidden">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Action Card */}
                    <div className="md:col-span-2 bg-white p-6 rounded-3xl shadow-sm border border-slate-200 space-y-6">
                      <div className="flex p-1 bg-slate-100 rounded-2xl">
                        <button 
                          onClick={() => setQuickTrackerMode('OUT')}
                          className={cn(
                            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all",
                            quickTrackerMode === 'OUT' ? "bg-rose-500 text-white shadow-lg shadow-rose-500/20" : "text-slate-400 hover:text-slate-600"
                          )}
                        >
                          <Minus size={14} /> OUT
                        </button>
                        <button 
                          onClick={() => setQuickTrackerMode('IN')}
                          className={cn(
                            "flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-xs font-bold transition-all",
                            quickTrackerMode === 'IN' ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/20" : "text-slate-400 hover:text-slate-600"
                          )}
                        >
                          <Plus size={14} /> IN
                        </button>
                      </div>

                      <div className="relative">
                        <input 
                          type="number" 
                          placeholder="Qty..."
                          value={quickTrackerQty}
                          onChange={(e) => setQuickTrackerQty(e.target.value)}
                          className="w-full bg-slate-50 border border-slate-200 rounded-3xl px-8 py-6 text-4xl font-bold text-center text-slate-800 placeholder:text-slate-200 focus:outline-none focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500 transition-all"
                        />
                      </div>

                      {isAdmin ? (
                        <button 
                          onClick={async () => {
                            if (!currentSelectedEntry || !quickTrackerQty) return;
                            const qty = parseInt(quickTrackerQty) || 0;
                            const delta = quickTrackerMode === 'IN' ? qty : -qty;
                            const success = await updateStock(currentSelectedEntry.sectionTitle, currentSelectedEntry.subTitle, currentSelectedEntry.item.size, currentSelectedEntry.item.gsm, delta);
                            if (!success) return;
                            
                            const newEntry = {
                              size: currentSelectedEntry.item.size,
                              gsm: currentSelectedEntry.item.gsm,
                              type: quickTrackerMode,
                              qty: qty,
                              date: new Date().toISOString().split('T')[0],
                              time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                              timestamp: Timestamp.now()
                            };
                            try {
                              await addDoc(collection(db, 'quickTrackerHistory'), newEntry);
                              setQuickTrackerQty('');
                            } catch (error) {
                              handleFirestoreError(error, OperationType.CREATE, 'quickTrackerHistory');
                            }
                          }}
                          disabled={!currentSelectedEntry || !quickTrackerQty}
                          className={cn(
                            "w-full py-5 rounded-3xl font-bold text-sm uppercase tracking-widest transition-all shadow-lg",
                            !currentSelectedEntry || !quickTrackerQty
                              ? "bg-slate-100 text-slate-300 cursor-not-allowed"
                              : quickTrackerMode === 'OUT' 
                                ? "bg-rose-100 text-rose-500 hover:bg-rose-200 shadow-rose-500/10" 
                                : "bg-emerald-100 text-emerald-500 hover:bg-emerald-200 shadow-emerald-500/10"
                          )}
                        >
                          CONFIRM
                        </button>
                      ) : (
                        <div className="w-full py-5 bg-slate-50 rounded-3xl flex items-center justify-center border border-slate-100">
                          <span className="text-xs font-black text-slate-300 uppercase tracking-widest">READ ONLY MODE</span>
                        </div>
                      )}
                    </div>

                    {/* Stats Card */}
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col items-center justify-center text-center space-y-2">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">ENDS IN</p>
                      <h4 className="text-3xl font-bold text-slate-800">N/A Days</h4>
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest pt-2 border-t border-slate-100 w-full">RATE: /D</p>
                    </div>
                  </div>

                  {/* History Card */}
                  <div className="flex-1 bg-white rounded-3xl shadow-sm border border-slate-200 flex flex-col min-h-0 overflow-hidden">
                    <div className="p-6 border-b border-slate-100 flex flex-col gap-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <Clock className="text-slate-400" size={18} />
                          <h3 className="text-xs font-bold text-slate-800 uppercase tracking-widest">HISTORY</h3>
                        </div>
                        {quickTrackerHistory.length > 0 && (
                          <div className="flex items-center gap-2">
                            <button 
                              onClick={() => {
                                setQuickTrackerHistorySearch('');
                                setQuickTrackerStartDate('');
                                setQuickTrackerEndDate('');
                              }}
                              className="text-[10px] font-bold text-blue-500 hover:text-blue-600 uppercase tracking-widest"
                            >
                              Reset
                            </button>
                          </div>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={14} />
                          <input 
                            type="text" 
                            placeholder="Search history..."
                            value={quickTrackerHistorySearch}
                            onChange={(e) => setQuickTrackerHistorySearch(e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-[11px] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <input 
                            type="date" 
                            value={quickTrackerStartDate}
                            onChange={(e) => setQuickTrackerStartDate(e.target.value)}
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          />
                          <span className="text-slate-300 text-xs">-</span>
                          <input 
                            type="date" 
                            value={quickTrackerEndDate}
                            onChange={(e) => setQuickTrackerEndDate(e.target.value)}
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-[11px] focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          />
                        </div>
                      </div>
                    </div>
                    <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
                      {filteredQuickTrackerHistory.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-slate-300 font-bold text-xs uppercase tracking-widest">
                          {quickTrackerHistory.length === 0 ? "NO RECORDS" : "NO MATCHES FOUND"}
                        </div>
                      ) : (
                        <div className="space-y-4">
                          {filteredQuickTrackerHistory.map(entry => (
                            <div key={entry.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100">
                              <div className="flex items-center gap-4">
                                <div className={cn(
                                  "w-10 h-10 rounded-xl flex items-center justify-center",
                                  entry.type === 'IN' ? "bg-emerald-100 text-emerald-600" : "bg-rose-100 text-rose-600"
                                )}>
                                  {entry.type === 'IN' ? <Plus size={18} /> : <Minus size={18} />}
                                </div>
                                <div>
                                  <p className="font-bold text-slate-900">{entry.size} <span className="text-slate-400 text-xs">({entry.gsm} GSM)</span></p>
                                  <div className="flex items-center gap-2">
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{entry.date}</p>
                                    <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{entry.time}</p>
                                  </div>
                                </div>
                              </div>
                              <div className={cn(
                                "text-lg font-bold",
                                entry.type === 'IN' ? "text-emerald-500" : "text-rose-500"
                              )}>
                                {entry.type === 'IN' ? '+' : '-'}{entry.qty}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              )}
            </motion.div>
          )}

          {activeTab === 'Stock In Logs' && (
            <motion.div
              key="stock-in"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              {/* Stock In Header */}
              <div className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6 mb-8">
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <button 
                    onClick={() => setActiveTab('Dashboard')}
                    className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors font-bold uppercase tracking-widest text-xs"
                  >
                    <ChevronRight className="rotate-180" size={16} />
                    BACK
                  </button>
                  <div className="h-8 w-px bg-emerald-500 hidden md:block"></div>
                  <h2 className="text-lg md:text-xl font-bold text-emerald-700 tracking-tight uppercase">STOCK IN LOGS</h2>
                </div>
                
                <div className="w-full md:ml-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="text" 
                      placeholder="Search logs..."
                      value={searchLogQuery}
                      onChange={(e) => setSearchLogQuery(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                    />
                  </div>
                  <button 
                    onClick={() => handleInitiateExport('pdf', 'stockIn')}
                    className="flex items-center gap-2 bg-rose-600 text-white px-6 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-rose-700 transition-all shadow-lg shadow-rose-500/20"
                  >
                    <FileText size={16} /> PDF
                  </button>
                  <button 
                    onClick={() => handleInitiateExport('xlsx', 'stockIn')}
                    className="flex items-center gap-2 bg-emerald-600 text-white px-6 py-2.5 rounded-2xl text-xs font-bold uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20"
                  >
                    <FileSpreadsheet size={16} /> EXCEL
                  </button>
                </div>
              </div>

              <div className="bg-white rounded-[40px] shadow-xl border border-slate-100 overflow-hidden">
                {/* Desktop Table View */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-center border-collapse">
                    <thead>
                      <tr className="bg-[#1e40af] text-white">
                        <th className="px-2 py-2 text-[11px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[90px]">DATE</th>
                        <th className="px-2 py-2 text-[11px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[70px]">MONTH</th>
                        <th className="px-2 py-2 text-[11px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[70px]">SIZE</th>
                        <th className="px-2 py-2 text-[11px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[50px]">GSM</th>
                        <th className="px-2 py-2 text-[11px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[50px]">IN</th>
                        <th className="px-2 py-2 text-[11px] font-bold uppercase tracking-widest border-r border-white/10">COMPANY</th>
                        <th className="px-2 py-2 text-[11px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[80px]">INVOICE</th>
                        <th className="px-2 py-2 text-[11px] font-bold uppercase tracking-widest border-r border-white/10 w-[90px]">STORAGE LOC</th>
                        <th className="px-2 py-2 text-[11px] font-bold uppercase tracking-widest border-r border-white/10">REMARKS</th>
                        <th className="px-2 py-2 text-[11px] font-bold uppercase tracking-widest whitespace-nowrap">ACTIONS</th>
                      </tr>
                      <tr className="bg-slate-100">
                        <th className="px-2 py-1 border-r border-slate-200 w-[90px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 font-normal text-slate-600"
                            value={logFilters.date}
                            onChange={(e) => setLogFilters({...logFilters, date: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[70px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 font-normal text-slate-600"
                            value={logFilters.month}
                            onChange={(e) => setLogFilters({...logFilters, month: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[70px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 font-normal text-slate-600"
                            value={logFilters.size}
                            onChange={(e) => setLogFilters({...logFilters, size: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[50px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 font-normal text-slate-600"
                            value={logFilters.gsm}
                            onChange={(e) => setLogFilters({...logFilters, gsm: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[50px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 font-normal text-slate-600"
                            value={logFilters.quantity}
                            onChange={(e) => setLogFilters({...logFilters, quantity: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 font-normal text-slate-600"
                            value={logFilters.company}
                            onChange={(e) => setLogFilters({...logFilters, company: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[80px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 font-normal text-slate-600"
                            value={logFilters.invoice}
                            onChange={(e) => setLogFilters({...logFilters, invoice: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[90px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 font-normal text-slate-600"
                            value={logFilters.storageLoc}
                            onChange={(e) => setLogFilters({...logFilters, storageLoc: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-2 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 font-normal text-slate-600"
                            value={logFilters.remarks}
                            onChange={(e) => setLogFilters({...logFilters, remarks: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1">
                          <button 
                            onClick={() => setLogFilters({
                              date: '', month: '', size: '', gsm: '', quantity: '', company: '', invoice: '', storageLoc: '', remarks: ''
                            })}
                            className="text-[8px] font-black text-rose-500 hover:text-rose-700 uppercase tracking-widest"
                          >
                            Clear
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredLogs.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="px-6 py-20 text-slate-400 font-bold uppercase tracking-widest text-xs">No logs found</td>
                        </tr>
                      ) : (
                        filteredLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-50 transition-colors" style={{ height: '10mm' }}>
                            <td className="px-2 py-1 text-[12px] font-bold text-slate-500 border-r border-slate-100 whitespace-nowrap w-[90px]">{formatDate(log.date)}</td>
                            <td className="px-2 py-1 text-[11px] font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap w-[70px] uppercase">{log.month}</td>
                            <td className="px-2 py-1 text-[12px] font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap w-[70px]">{log.size}</td>
                            <td className="px-2 py-1 text-[12px] font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap w-[50px]">{log.gsm}</td>
                            <td className="px-2 py-1 text-[12px] font-black text-emerald-600 border-r border-slate-100 whitespace-nowrap w-[50px]">{log.quantity}</td>
                            <td className="px-2 py-1 text-[11px] font-bold text-slate-900 border-r border-slate-100 text-left">{log.company}</td>
                            <td className="px-2 py-1 text-[11px] font-bold text-slate-900 uppercase border-r border-slate-100 whitespace-nowrap w-[80px]">{log.invoice}</td>
                            <td className="px-2 py-1 text-[11px] text-slate-500 border-r border-slate-100 uppercase w-[90px]">{log.storageLoc}</td>
                            <td className="px-2 py-1 text-[11px] text-slate-500 border-r border-slate-100">{log.remarks === 'Stock Adjusted' ? '' : log.remarks}</td>
                            <td className="px-2 py-1 whitespace-nowrap">
                              {isAdmin ? (
                                <div className="flex items-center justify-center gap-1">
                                  <button 
                                    onClick={() => setEditingLog(log)}
                                    className="p-1 text-blue-500 hover:bg-blue-50 rounded transition-colors"
                                  >
                                    <Edit2 size={12} />
                                  </button>
                                  <button 
                                    onClick={() => {
                                      setConfirmModal({
                                        isOpen: true,
                                        title: 'Delete Log',
                                        message: 'Are you sure you want to delete this log? This action cannot be undone.',
                                        onConfirm: async () => {
                                          try {
                                            await deleteDoc(doc(db, 'stockInLogs', log.id));
                                            logAction(`Deleted stock in log: ${log.size}x${log.gsm}`);
                                            toast.success('Log deleted successfully');
                                          } catch (error) {
                                            handleFirestoreError(error, OperationType.DELETE, `stockInLogs/${log.id}`);
                                          }
                                        }
                                      });
                                    }}
                                    className="p-1 text-rose-500 hover:bg-rose-50 rounded transition-colors"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                </div>
                              ) : (
                                <div className="flex items-center justify-center">
                                  <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">READ ONLY</span>
                                </div>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card View */}
                <div className="lg:hidden divide-y divide-slate-100">
                  {filteredLogs.length === 0 ? (
                    <div className="px-6 py-12 text-center text-slate-400 font-bold uppercase tracking-widest text-xs">No logs found</div>
                  ) : (
                    filteredLogs.map((log) => (
                      <div key={log.id} className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-bold text-slate-500">{formatDate(log.date)}</div>
                          <div className="text-sm font-black text-emerald-600">+{log.quantity}</div>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-sm font-bold text-slate-900">{log.size}</div>
                            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{log.gsm} GSM</div>
                          </div>
                          <div className="text-right">
                            <div className="text-[10px] font-black text-slate-900 uppercase">{log.company}</div>
                            <div className="text-[10px] font-medium text-slate-500 uppercase">INV: {log.invoice}</div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <div className="text-[10px] font-medium text-slate-500">LOC: {log.storageLoc}</div>
                          <div className="flex items-center gap-2">
                            {isAdmin ? (
                              <>
                                <button 
                                  onClick={() => setEditingLog(log)}
                                  className="p-2 text-blue-500 hover:bg-blue-50 rounded-lg transition-colors border border-blue-100"
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button 
                                  onClick={() => {
                                    setConfirmModal({
                                      isOpen: true,
                                      title: 'Delete Log',
                                      message: 'Are you sure you want to delete this log? This action cannot be undone.',
                                      onConfirm: async () => {
                                        try {
                                          await deleteDoc(doc(db, 'stockInLogs', log.id));
                                          toast.success('Log deleted successfully');
                                        } catch (error) {
                                          handleFirestoreError(error, OperationType.DELETE, `stockInLogs/${log.id}`);
                                        }
                                      }
                                    });
                                  }}
                                  className="p-2 text-rose-500 hover:bg-rose-50 rounded-lg transition-colors border border-rose-100"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            ) : (
                              <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">READ ONLY</span>
                            )}
                          </div>
                        </div>

                        {log.remarks && log.remarks !== 'Stock Adjusted' && (
                          <div className="p-3 bg-slate-50 rounded-xl text-[10px] text-slate-500 italic">
                            {log.remarks}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Edit Log Modal */}
              <AnimatePresence>
                {editingLog && (
                  <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-white rounded-[40px] shadow-2xl w-full max-w-2xl overflow-hidden"
                    >
                      <div className="p-8 space-y-8">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-emerald-50 rounded-2xl flex items-center justify-center text-emerald-600">
                              <Edit2 size={20} />
                            </div>
                            <div>
                              <h3 className="text-xl font-bold text-slate-900 uppercase tracking-tight">Edit Stock In Log</h3>
                              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Modify existing entry details</p>
                            </div>
                          </div>
                          <button 
                            onClick={() => setEditingLog(null)}
                            className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400"
                          >
                            <X size={20} />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date</label>
                            <input 
                              type="date" 
                              value={editingLog.date || ''}
                              onChange={(e) => setEditingLog({ ...editingLog, date: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Quantity</label>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  const cur = parseInt(editingLog.quantity) || 0;
                                  setEditingLog({ ...editingLog, quantity: Math.max(0, cur - 1) });
                                }}
                                className="w-10 h-10 bg-slate-100 hover:bg-emerald-50 text-emerald-700 border border-slate-200 rounded-xl flex items-center justify-center font-bold transition-all cursor-pointer select-none shrink-0"
                              >
                                <Minus size={16} />
                              </button>
                              <input 
                                type="number" 
                                value={editingLog.quantity}
                                onChange={(e) => setEditingLog({ ...editingLog, quantity: parseInt(e.target.value) || 0 })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-center text-sm font-bold text-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const cur = parseInt(editingLog.quantity) || 0;
                                  setEditingLog({ ...editingLog, quantity: cur + 1 });
                                }}
                                className="w-10 h-10 bg-slate-100 hover:bg-emerald-50 text-emerald-700 border border-slate-200 rounded-xl flex items-center justify-center font-bold transition-all cursor-pointer select-none shrink-0"
                              >
                                <Plus size={16} />
                              </button>
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Company</label>
                            <input 
                              type="text" 
                              value={editingLog.company}
                              onChange={(e) => setEditingLog({ ...editingLog, company: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Invoice</label>
                            <input 
                              type="text" 
                              value={editingLog.invoice}
                              onChange={(e) => setEditingLog({ ...editingLog, invoice: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Storage Location</label>
                            <input 
                              type="text" 
                              value={editingLog.storageLoc}
                              onChange={(e) => setEditingLog({ ...editingLog, storageLoc: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Remarks</label>
                            <input 
                              type="text" 
                              value={editingLog.remarks}
                              onChange={(e) => setEditingLog({ ...editingLog, remarks: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-end gap-4 pt-6 border-t border-slate-100">
                          <button 
                            onClick={() => setEditingLog(null)}
                            className="px-8 py-3 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors"
                          >
                            Cancel
                          </button>
                          <button 
                            onClick={async () => {
                              try {
                                await updateDoc(doc(db, 'stockInLogs', editingLog.id), editingLog);
                                logAction(`Updated stock in log: ${editingLog.size}x${editingLog.gsm}`);
                                setEditingLog(null);
                              } catch (error) {
                                handleFirestoreError(error, OperationType.UPDATE, `stockInLogs/${editingLog.id}`);
                              }
                            }}
                            className="flex items-center gap-2 bg-emerald-600 text-white px-10 py-3 rounded-2xl text-sm font-bold hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20"
                          >
                            <Save size={18} />
                            Save Changes
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {activeTab === 'Stock Out Logs' && (
            <motion.div
              key="stock-out-logs"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              {/* Header */}
              <div className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6 mb-8">
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <button 
                    onClick={() => setActiveTab('Dashboard')}
                    className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors font-bold uppercase tracking-widest text-xs"
                  >
                    <ChevronRight className="rotate-180" size={16} />
                    BACK
                  </button>
                  <div className="h-8 w-px bg-slate-200 hidden md:block"></div>
                  <h2 className="text-lg md:text-xl font-bold text-rose-800 tracking-tight uppercase">STOCK OUT LOGS (DELIVERED)</h2>
                </div>
                
                <div className="w-full md:ml-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="text" 
                      placeholder="Search logs..."
                      value={searchStockOutLogQuery}
                      onChange={(e) => setSearchStockOutLogQuery(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleInitiateExport('pdf', 'stockOut')}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-rose-600 text-white px-4 py-2.5 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-rose-700 transition-all shadow-lg shadow-rose-500/20"
                    >
                      <FileText size={16} /> PDF
                    </button>
                    <button 
                      onClick={() => handleInitiateExport('xlsx', 'stockOut')}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20"
                    >
                      <FileSpreadsheet size={16} /> EXCEL
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-[40px] shadow-xl border border-slate-100 overflow-hidden">
                {/* Desktop Table View */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-center border-collapse">
                    <thead>
                      <tr className="bg-[#8b1a1a] text-white">
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 first:rounded-tl-[40px] whitespace-nowrap w-[90px]">DATE</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[80px]">SIZE</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[70px]">GSM</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[60px]">OUT</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[80px]">UNIT</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 w-[90px]">ITEM CODE</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10">WORK NAME</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[80px]">CUT SIZE</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[60px]">SHEETS</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[90px]">STATUS</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[100px]">DELIVERY DATE</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 w-[90px]">VEHICLE</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 w-[80px]">LOCATION</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 w-[120px]">REMARKS</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest last:rounded-tr-[40px] whitespace-nowrap">ACTIONS</th>
                      </tr>
                      <tr className="bg-slate-100">
                        <th className="px-2 py-1 border-r border-slate-200 w-[90px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.date}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, date: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[80px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.size}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, size: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[70px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.gsm}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, gsm: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[60px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.out}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, out: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[80px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.unit}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, unit: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[90px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.itemCode}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, itemCode: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-2 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.workName}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, workName: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[80px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.cutSize}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, cutSize: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[60px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.sheets}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, sheets: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[90px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.status}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, status: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[100px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.deliveryDate}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, deliveryDate: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[90px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.vehicle}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, vehicle: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[80px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.location}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, location: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[120px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-2 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-rose-500 font-normal text-slate-600"
                            value={stockOutFilters.remarks}
                            onChange={(e) => setStockOutFilters({...stockOutFilters, remarks: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1">
                          <button 
                            onClick={() => setStockOutFilters({
                              date: '', size: '', gsm: '', out: '', unit: '', itemCode: '', workName: '', cutSize: '', sheets: '', status: '', deliveryDate: '', vehicle: '', location: '', remarks: ''
                            })}
                            className="text-[8px] font-black text-rose-500 hover:text-rose-700 uppercase tracking-widest"
                          >
                            Clear
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredOutLogs.length === 0 ? (
                        <tr>
                          <td colSpan={14} className="px-6 py-20 text-slate-400 font-bold uppercase tracking-widest text-xs">No logs found</td>
                        </tr>
                      ) : (
                        filteredOutLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-slate-50 transition-colors" style={{ height: '10mm' }}>
                            <td className="px-1 py-1 text-[11px] font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap w-[90px]">{formatDate(log.date)}</td>
                            <td className="px-1 py-1 text-[11px] font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap w-[80px]">{log.size}</td>
                            <td className="px-1 py-1 text-[11px] font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap w-[70px]">{log.gsm}</td>
                            <td className="px-1 py-1 text-[11px] font-bold text-rose-600 border-r border-slate-100 whitespace-nowrap w-[60px]">{log.out}</td>
                            <td className="px-1 py-1 text-[10px] font-bold text-slate-500 border-r border-slate-100 whitespace-nowrap w-[80px]">{log.unit}</td>
                            <td className="px-1 py-1 text-[10px] font-black text-blue-600 uppercase border-r border-slate-100 w-[90px]">{log.itemCode}</td>
                            <td className="px-1 py-1 text-[11px] font-bold text-slate-900 border-r border-slate-100 text-left">{log.workName}</td>
                            <td className="px-1 py-1 text-[11px] font-bold text-blue-600 border-r border-slate-100 whitespace-nowrap w-[80px]">{log.cutSize}</td>
                            <td className="px-1 py-1 text-[11px] font-bold text-blue-600 border-r border-slate-100 whitespace-nowrap w-[60px]">{log.sheets}</td>
                            <td className="px-1 py-1 border-r border-slate-100 whitespace-nowrap w-[90px]">
                              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg bg-emerald-100 text-emerald-600">
                                {log.status}
                              </span>
                            </td>
                            <td className="px-1 py-1 text-[11px] font-bold text-emerald-600 border-r border-slate-100 whitespace-nowrap w-[100px]">{formatDate(log.deliveryDate || log.date)}</td>
                            <td className="px-1 py-1 text-[10px] font-bold text-slate-900 border-r border-slate-100 w-[90px]">{log.vehicle}</td>
                            <td className="px-1 py-1 text-[10px] font-bold text-slate-900 border-r border-slate-100 w-[80px]">{log.location}</td>
                            <td className="px-1 py-1 text-[10px] text-slate-500 border-r border-slate-100 w-[120px]">{log.remarks === 'Stock Adjusted' ? '' : log.remarks}</td>
                            <td className="px-1 py-1 whitespace-nowrap">
                              {canEdit ? (
                                <div className="flex items-center justify-center gap-2">
                                  <button 
                                    onClick={() => setEditingStockOutLog({ ...log })}
                                    className="p-1.5 text-slate-400 hover:bg-slate-100 rounded-lg transition-colors border border-slate-200"
                                    title="Edit"
                                  >
                                    <Edit2 size={14} />
                                  </button>
                                  <button 
                                    onClick={async () => {
                                      setConfirmModal({
                                        isOpen: true,
                                        title: 'Delete Log',
                                        message: 'Are you sure you want to delete this stock out log? This will NOT restore the stock automatically.',
                                        onConfirm: async () => {
                                          try {
                                            await deleteDoc(doc(db, 'stockOutLogs', log.id));
                                            logAction(`Deleted stock out log for ${log.workName}`);
                                            toast.success('Log deleted successfully');
                                          } catch (error) {
                                            handleFirestoreError(error, OperationType.DELETE, `stockOutLogs/${log.id}`);
                                          }
                                        }
                                      });
                                    }}
                                    className="p-1.5 text-rose-400 hover:bg-rose-50 rounded-lg transition-colors border border-rose-200"
                                    title="Delete"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">READ ONLY</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card View */}
                <div className="lg:hidden divide-y divide-slate-100">
                  {filteredOutLogs.length === 0 ? (
                    <div className="px-6 py-12 text-center text-slate-400 font-bold uppercase tracking-widest text-xs">No logs found</div>
                  ) : (
                    filteredOutLogs.map((log) => (
                      <div key={log.id} className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="text-xs font-bold text-slate-500">{formatDate(log.date)}</div>
                          <div className="text-sm font-black text-rose-600">-{log.out} <span className="text-[8px] uppercase">{log.unit}</span></div>
                        </div>
                        
                        <div>
                          <div className="text-sm font-bold text-slate-900">{log.workName}</div>
                          <div className="text-[10px] font-black text-blue-600 uppercase">{log.itemCode}</div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Size / GSM</div>
                            <div className="text-xs font-bold text-slate-800">{log.size} / {log.gsm}</div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Delivery Date</div>
                            <div className="text-xs font-bold text-emerald-600">{formatDate(log.deliveryDate || log.date)}</div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Vehicle</div>
                            <div className="text-xs font-bold text-slate-800 uppercase">{log.vehicle}</div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Location</div>
                            <div className="text-xs font-bold text-slate-800 uppercase">{log.location}</div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between pt-2">
                          <span className="text-[10px] font-bold uppercase px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-600">
                            {log.status}
                          </span>
                          <div className="text-[10px] font-medium text-slate-500">
                            CS: {log.cutSize} | SH: {log.sheets}
                          </div>
                        </div>

                        {log.remarks && log.remarks !== 'Stock Adjusted' && (
                          <div className="p-3 bg-slate-50 rounded-xl text-[10px] text-slate-500 italic">
                            {log.remarks}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Edit Stock Out Log Modal */}
                <AnimatePresence>
                  {editingStockOutLog && (
                    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                      <motion.div 
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="bg-white rounded-[40px] shadow-2xl w-full max-w-2xl overflow-hidden"
                      >
                        <div className="p-8 space-y-8">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-rose-50 rounded-2xl flex items-center justify-center text-rose-600">
                                <Edit2 size={20} />
                              </div>
                              <div>
                                <h3 className="text-xl font-bold text-slate-900 uppercase tracking-tight">Edit Stock Out Log</h3>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Modify existing delivery details</p>
                              </div>
                            </div>
                            <button 
                              onClick={() => setEditingStockOutLog(null)}
                              className="p-2 hover:bg-slate-100 rounded-xl transition-colors text-slate-400"
                            >
                              <X size={20} />
                            </button>
                          </div>

                          <div className="grid grid-cols-2 gap-6">
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date</label>
                              <input 
                                type="date" 
                                value={editingStockOutLog.date}
                                onChange={(e) => setEditingStockOutLog({ ...editingStockOutLog, date: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Quantity Out</label>
                              <div className="flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const cur = parseInt(editingStockOutLog.out) || 0;
                                    setEditingStockOutLog({ ...editingStockOutLog, out: Math.max(0, cur - 1) });
                                  }}
                                  className="w-10 h-10 bg-slate-100 hover:bg-rose-50 text-rose-700 border border-slate-200 rounded-xl flex items-center justify-center font-bold transition-all cursor-pointer select-none shrink-0"
                                >
                                  <Minus size={16} />
                                </button>
                                <input 
                                  type="number" 
                                  value={editingStockOutLog.out}
                                  onChange={(e) => setEditingStockOutLog({ ...editingStockOutLog, out: parseInt(e.target.value) || 0 })}
                                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-center text-sm font-bold text-rose-600 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const cur = parseInt(editingStockOutLog.out) || 0;
                                    setEditingStockOutLog({ ...editingStockOutLog, out: cur + 1 });
                                  }}
                                  className="w-10 h-10 bg-slate-100 hover:bg-rose-50 text-rose-700 border border-slate-200 rounded-xl flex items-center justify-center font-bold transition-all cursor-pointer select-none shrink-0"
                                >
                                  <Plus size={16} />
                                </button>
                              </div>
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Work Name</label>
                              <input 
                                type="text" 
                                value={editingStockOutLog.workName}
                                onChange={(e) => setEditingStockOutLog({ ...editingStockOutLog, workName: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Item Code</label>
                              <input 
                                type="text" 
                                value={editingStockOutLog.itemCode}
                                onChange={(e) => setEditingStockOutLog({ ...editingStockOutLog, itemCode: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Vehicle</label>
                              <input 
                                type="text" 
                                value={editingStockOutLog.vehicle}
                                onChange={(e) => setEditingStockOutLog({ ...editingStockOutLog, vehicle: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Location</label>
                              <input 
                                type="text" 
                                value={editingStockOutLog.location}
                                onChange={(e) => setEditingStockOutLog({ ...editingStockOutLog, location: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Delivery Date</label>
                              <input 
                                type="date" 
                                value={editingStockOutLog.deliveryDate || editingStockOutLog.date}
                                onChange={(e) => setEditingStockOutLog({ ...editingStockOutLog, deliveryDate: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                              />
                            </div>
                            <div className="space-y-1.5">
                              <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Remarks</label>
                              <input 
                                type="text" 
                                value={editingStockOutLog.remarks}
                                onChange={(e) => setEditingStockOutLog({ ...editingStockOutLog, remarks: e.target.value })}
                                className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                              />
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-4 pt-6 border-t border-slate-100">
                            <button 
                              onClick={() => setEditingStockOutLog(null)}
                              className="px-8 py-3 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors"
                            >
                              Cancel
                            </button>
                            <button 
                              onClick={async () => {
                                try {
                                  const originalLog = stockOutLogs.find(l => l.id === editingStockOutLog.id);
                                  if (originalLog) {
                                    const origQty = Number(originalLog.out) || 0;
                                    const newQty = Number(editingStockOutLog.out) || 0;
                                    const delta = origQty - newQty;
                                    if (delta !== 0) {
                                      await updateStockByGlobal(editingStockOutLog.size, editingStockOutLog.gsm, delta);
                                    }
                                  }
                                  await updateDoc(doc(db, 'stockOutLogs', editingStockOutLog.id), editingStockOutLog);
                                  logAction(`Updated stock out log: ${editingStockOutLog.workName}`);
                                  setEditingStockOutLog(null);
                                  toast.success('Log updated successfully');
                                } catch (error) {
                                  handleFirestoreError(error, OperationType.UPDATE, `stockOutLogs/${editingStockOutLog.id}`);
                                }
                              }}
                              className="flex items-center gap-2 bg-rose-600 text-white px-10 py-3 rounded-2xl text-sm font-bold hover:bg-rose-700 transition-all shadow-lg shadow-rose-500/20"
                            >
                              <Save size={18} />
                              Save Changes
                            </button>
                          </div>
                        </div>
                      </motion.div>
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </motion.div>
          )}

          {activeTab === 'Pending Works' && (
            <motion.div
              key="pending-works"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-8"
            >
              {/* Header */}
              <div className="flex flex-col md:flex-row items-start md:items-center gap-4 md:gap-6 mb-8">
                <div className="flex items-center gap-4 w-full md:w-auto">
                  <button 
                    onClick={() => setActiveTab('Dashboard')}
                    className="flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors font-bold uppercase tracking-widest text-xs"
                  >
                    <ChevronRight className="rotate-180" size={16} />
                    BACK
                  </button>
                  <div className="h-8 w-px bg-slate-200 hidden md:block"></div>
                  <div className="flex items-center gap-3">
                    <Clock className="text-orange-500" size={24} />
                    <h2 className="text-lg md:text-xl font-bold text-[#0f2a43] tracking-tight uppercase">PENDING WORKS</h2>
                  </div>
                </div>
                
                <div className="w-full md:ml-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
                  <div className="relative flex-1 sm:w-64">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input 
                      type="text" 
                      placeholder="Search operational queue..."
                      value={searchPendingQuery}
                      onChange={(e) => setSearchPendingQuery(e.target.value)}
                      className="w-full bg-white border border-slate-200 rounded-2xl pl-12 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleInitiateExport('pdf', 'pendingWorks')}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-rose-600 text-white px-4 py-2.5 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-rose-700 transition-all shadow-lg shadow-rose-500/20"
                    >
                      <FileText size={16} /> PDF
                    </button>
                    <button 
                      onClick={() => handleInitiateExport('xlsx', 'pendingWorks')}
                      className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-emerald-600 text-white px-4 py-2.5 rounded-2xl text-[10px] font-bold uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20"
                    >
                      <FileSpreadsheet size={16} /> EXCEL
                    </button>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-[40px] shadow-xl border border-slate-100 overflow-hidden">
                {/* Desktop Table View */}
                <div className="hidden lg:block overflow-x-auto">
                  <table className="w-full text-center border-collapse">
                    <thead>
                      <tr className="bg-[#f26522] text-white">
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[90px]">DATE</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[70px]">SIZE</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[50px]">GSM</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[50px]">QTY</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 w-[90px]">COMPANY</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 w-[80px]">ITEM CODE</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10">WORK NAME</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[80px]">CUT SIZE</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[60px]">SHEETS</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 w-[80px]">PRIORITY</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 whitespace-nowrap w-[100px]">STATUS</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest border-r border-white/10 w-[120px]">REMARKS</th>
                        <th className="px-1 py-2 text-[10px] font-bold uppercase tracking-widest whitespace-nowrap">ACTIONS</th>
                      </tr>
                      <tr className="bg-slate-100">
                        <th className="px-2 py-1 border-r border-slate-200 w-[90px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-orange-500 font-normal text-slate-600"
                            value={pendingWorksFilters.date}
                            onChange={(e) => setPendingWorksFilters({...pendingWorksFilters, date: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[70px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-orange-500 font-normal text-slate-600"
                            value={pendingWorksFilters.size}
                            onChange={(e) => setPendingWorksFilters({...pendingWorksFilters, size: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[50px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-orange-500 font-normal text-slate-600"
                            value={pendingWorksFilters.gsm}
                            onChange={(e) => setPendingWorksFilters({...pendingWorksFilters, gsm: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[50px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-orange-500 font-normal text-slate-600"
                            value={pendingWorksFilters.qty}
                            onChange={(e) => setPendingWorksFilters({...pendingWorksFilters, qty: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[90px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-orange-500 font-normal text-slate-600"
                            value={pendingWorksFilters.company}
                            onChange={(e) => setPendingWorksFilters({...pendingWorksFilters, company: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[80px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-orange-500 font-normal text-slate-600"
                            value={pendingWorksFilters.itemCode}
                            onChange={(e) => setPendingWorksFilters({...pendingWorksFilters, itemCode: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-orange-500 font-normal text-slate-600"
                            value={pendingWorksFilters.workName}
                            onChange={(e) => setPendingWorksFilters({...pendingWorksFilters, workName: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[80px]"></th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[60px]"></th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[80px]"></th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[100px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-1 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-orange-500 font-normal text-slate-600"
                            value={pendingWorksFilters.status}
                            onChange={(e) => setPendingWorksFilters({...pendingWorksFilters, status: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1 border-r border-slate-200 w-[120px]">
                          <input 
                            type="text" 
                            placeholder="Filter..." 
                            className="w-full text-[11px] px-2 py-1 rounded border border-slate-300 focus:outline-none focus:ring-1 focus:ring-orange-500 font-normal text-slate-600"
                            value={pendingWorksFilters.remarks}
                            onChange={(e) => setPendingWorksFilters({...pendingWorksFilters, remarks: e.target.value})}
                          />
                        </th>
                        <th className="px-2 py-1">
                          <button 
                            onClick={() => setPendingWorksFilters({
                              date: '', size: '', gsm: '', qty: '', company: '', itemCode: '', workName: '', status: '', remarks: ''
                            })}
                            className="text-[8px] font-black text-rose-500 hover:text-rose-700 uppercase tracking-widest"
                          >
                            Clear
                          </button>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredPendingWorks.length === 0 ? (
                        <tr>
                          <td colSpan={13} className="px-6 py-20 text-slate-400 font-bold uppercase tracking-widest text-xs">No pending works found</td>
                        </tr>
                      ) : (
                        filteredPendingWorks.map((work) => (
                          <tr key={work.id} className="hover:bg-slate-50 transition-colors" style={{ height: '10mm' }}>
                            <td className="px-1 py-1 text-[11px] font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap w-[90px]">{formatDate(work.date)}</td>
                            <td className="px-1 py-1 text-[11px] font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap w-[70px]">{work.size}</td>
                            <td className="px-1 py-1 text-[11px] font-bold text-slate-900 border-r border-slate-100 whitespace-nowrap w-[50px]">{work.gsm}</td>
                            <td 
                              onClick={() => canEdit && setEditingPendingWork({ ...work })}
                              className={cn(
                                "px-1 py-1 text-[11px] font-bold border-r border-slate-100 whitespace-nowrap w-[50px]",
                                canEdit ? "cursor-pointer hover:bg-blue-50/80 transition-colors" : ""
                              )}
                              title={canEdit ? "Click to adjust quantity & restore/update inventory" : undefined}
                            >
                              <span className="text-rose-500 font-bold">{work.qty}</span>
                              <span className="text-[9px] text-slate-400 ml-1 uppercase">{work.unit}</span>
                            </td>
                            <td className="px-1 py-1 text-[10px] font-black text-slate-900 uppercase border-r border-slate-100 w-[90px]">{work.company}</td>
                            <td className="px-1 py-1 text-[10px] font-black text-blue-600 uppercase border-r border-slate-100 w-[80px]">{work.itemCode}</td>
                            <td className="px-1 py-1 text-[11px] font-bold text-slate-900 border-r border-slate-100 text-left">{work.workName}</td>
                            <td className="px-1 py-1 text-[11px] font-bold text-blue-600 border-r border-slate-100 whitespace-nowrap w-[80px]">{work.cutSize}</td>
                            <td className="px-1 py-1 text-[11px] font-bold text-blue-600 border-r border-slate-100 whitespace-nowrap w-[60px]">{work.sheets}</td>
                            <td className="px-1 py-1 border-r border-slate-100 whitespace-nowrap w-[80px]">
                              <select 
                                value={work.priority}
                                disabled={!canEdit}
                                onChange={async (e) => {
                                  if (canEdit) {
                                    try {
                                      await updateDoc(doc(db, 'pendingWorks', work.id), { priority: e.target.value });
                                      logAction(`Updated priority for work ${work.workName}`);
                                    } catch (error) {
                                      handleFirestoreError(error, OperationType.UPDATE, `pendingWorks/${work.id}`);
                                    }
                                  }
                                }}
                                className={cn(
                                  "text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg focus:outline-none border-none w-full",
                                  !canEdit ? "cursor-not-allowed opacity-80" : "cursor-pointer",
                                  work.priority === 'HIGH' ? "bg-rose-100 text-rose-600" : 
                                  work.priority === 'MEDIUM' ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-600"
                                )}
                              >
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Med</option>
                                <option value="HIGH">High</option>
                              </select>
                            </td>
                            <td className="px-1 py-1 border-r border-slate-100 whitespace-nowrap w-[100px]">
                              <select 
                                value={work.status}
                                disabled={!canEdit}
                                onChange={async (e) => {
                                  if (canEdit) {
                                    const newStatus = e.target.value.toUpperCase();
                                    try {
                                      if (newStatus === 'CANCELLED' && work.status !== 'CANCELLED') {
                                        await updateStockByGlobal(work.size, work.gsm, work.qty);
                                        toast.success(`Restored ${work.qty} units to Main Inventory`);
                                      } else if (work.status === 'CANCELLED' && newStatus !== 'CANCELLED') {
                                        await updateStockByGlobal(work.size, work.gsm, -work.qty);
                                        toast.info(`Deducted ${work.qty} units from Main Inventory`);
                                      }
                                      await updateDoc(doc(db, 'pendingWorks', work.id), { status: newStatus });
                                      logAction(`Updated status for work ${work.workName} to ${newStatus}`);
                                    } catch (error) {
                                      handleFirestoreError(error, OperationType.UPDATE, `pendingWorks/${work.id}`);
                                    }
                                  }
                                }}
                                className={cn(
                                  "text-[10px] font-bold uppercase px-2 py-0.5 rounded-lg focus:outline-none border-none w-full transition-colors",
                                  !canEdit ? "cursor-not-allowed opacity-80" : "cursor-pointer",
                                  work.status === 'CUTTING' ? "bg-amber-50 text-amber-700 font-extrabold" :
                                  work.status === 'CUTTING FINISHED' ? "bg-blue-50 text-blue-700 font-extrabold" :
                                  work.status === 'PRINTING' ? "bg-purple-50 text-purple-700 font-extrabold" :
                                  work.status === 'PACKING' ? "bg-indigo-50 text-indigo-700 font-extrabold" :
                                  work.status === 'OUT OF STOCK' ? "bg-rose-50 text-rose-700 font-extrabold" :
                                  work.status === 'ORDER PLACED' ? "bg-cyan-50 text-cyan-700 font-extrabold" :
                                  work.status === 'WAITING FOR REEL' ? "bg-yellow-50 text-yellow-700 font-extrabold" :
                                  work.status === 'CANCELLED' ? "bg-slate-200 text-slate-500 line-through" :
                                  "bg-slate-100 text-slate-700 font-bold"
                                )}
                              >
                                <option value="CUTTING">Cutting</option>
                                <option value="CUTTING FINISHED">Cut Fin</option>
                                <option value="PRINTING">Printing</option>
                                <option value="PACKING">Packing</option>
                                <option value="OUT OF STOCK">OOS</option>
                                <option value="ORDER PLACED">Ordered</option>
                                <option value="WAITING FOR REEL">Waiting</option>
                                <option value="PENDING">Pending</option>
                                <option value="CANCELLED">Cancelled</option>
                                <option value="OTHER">Other</option>
                              </select>
                            </td>
                            <td className="px-1 py-1 text-[10px] text-slate-500 border-r border-slate-100 w-[120px]">{work.remarks}</td>
                            <td className="px-1 py-1 whitespace-nowrap">
                              {canEdit ? (
                                <div className="flex items-center justify-center gap-1">
                                  <button 
                                    onClick={async () => {
                                      const newCard = {
                                        workName: work.workName || '',
                                        size: work.cutSize || work.size || '',
                                        gsm: String(work.gsm || '').replace(/GSM/i, '').trim(),
                                        totalGross: `${work.qty} ${work.unit || 'GROSS'}`,
                                        deliveryLoc: '',
                                        jobCardNo: generateJobCardNo(workOrderPrefix, jobCards.length),
                                        date: work.date || new Date().toISOString().split('T')[0],
                                        loadingDate: '',
                                        timestamp: Timestamp.now()
                                      };
                                      try {
                                        await addDoc(collection(db, 'jobCards'), newCard);
                                        toast.success(`Job Card created for "${work.workName}"!`);
                                        setActiveTab('Job Card Generator');
                                      } catch (err: any) {
                                        toast.error('Failed to create Job Card');
                                      }
                                    }}
                                    className="p-1 text-purple-600 hover:bg-purple-50 rounded transition-colors border border-purple-200"
                                    title="Generate Job Card for this Work"
                                  >
                                    <FileText size={12} />
                                  </button>
                                  <button 
                                    onClick={() => setEditingPendingWork({ ...work })}
                                    className="p-1 text-slate-400 hover:bg-slate-100 rounded transition-colors border border-slate-200"
                                    title="Edit"
                                  >
                                    <Edit2 size={12} />
                                  </button>
                                  <button 
                                    onClick={() => handleDeletePendingWork(work)}
                                    className="p-1 text-rose-500 hover:bg-rose-50 rounded transition-colors border border-rose-200"
                                    title="Delete & Restore Stock to Main Inventory"
                                  >
                                    <Trash2 size={12} />
                                  </button>
                                  <button 
                                    onClick={() => setDeliveringWork(work)}
                                    className="p-1 text-emerald-500 hover:bg-emerald-50 rounded transition-colors border border-emerald-200"
                                    title="Deliver (with details)"
                                  >
                                    <Truck size={12} />
                                  </button>
                                  <button 
                                    disabled={isDelivering}
                                    onClick={async () => {
                                      setIsDelivering(true);
                                      const success = await handleDeliverWork(work, {
                                        vehicleNumber: 'KL65S7466',
                                        deliveryLocation: 'AKP',
                                        deliveryDate: new Date().toISOString().split('T')[0]
                                      });
                                      if (success) {
                                        toast.success(`"${work.workName}" delivered successfully!`);
                                      }
                                      setIsDelivering(false);
                                    }}
                                    className="p-1 text-blue-500 hover:bg-blue-50 rounded transition-colors border border-blue-200 disabled:opacity-50 disabled:cursor-not-allowed"
                                    title="Quick Deliver"
                                  >
                                    <Zap size={12} />
                                  </button>
                                </div>
                              ) : (
                                <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">READ ONLY</span>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card View */}
                <div className="lg:hidden divide-y divide-slate-100">
                  {filteredPendingWorks.length === 0 ? (
                    <div className="px-6 py-12 text-center text-slate-400 font-bold uppercase tracking-widest text-xs">No pending works found</div>
                  ) : (
                    filteredPendingWorks.map((work) => (
                      <div key={work.id} className="p-6 space-y-4">
                        <div className="flex items-center justify-between">
                          <div className="text-[10px] font-black text-blue-600 uppercase">{work.itemCode}</div>
                          <div className="text-xs font-bold text-slate-400">{formatDate(work.date)}</div>
                        </div>
                        
                        <div>
                          <div className="text-sm font-bold text-slate-900">{work.workName}</div>
                          <div className="text-[10px] font-black text-slate-500 uppercase">{work.company}</div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="space-y-1">
                            <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Size / GSM</div>
                            <div className="text-xs font-bold text-slate-800">{work.size} / {work.gsm}</div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Qty</div>
                            <div className="text-xs font-bold text-rose-500">{work.qty} <span className="text-[8px] text-slate-400 uppercase">{work.unit}</span></div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Cut Size</div>
                            <div className="text-xs font-bold text-blue-600">{work.cutSize}</div>
                          </div>
                          <div className="space-y-1">
                            <div className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">Sheets</div>
                            <div className="text-xs font-bold text-blue-600">{work.sheets}</div>
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row gap-3 pt-2">
                          <div className="flex-1">
                            <select 
                              value={work.priority}
                              disabled={!canEdit}
                              onChange={async (e) => {
                                if (canEdit) {
                                  try {
                                    await updateDoc(doc(db, 'pendingWorks', work.id), { priority: e.target.value });
                                  } catch (error) {
                                    handleFirestoreError(error, OperationType.UPDATE, `pendingWorks/${work.id}`);
                                  }
                                }
                              }}
                              className={cn(
                                "w-full text-[10px] font-bold uppercase px-3 py-2 rounded-xl focus:outline-none border border-slate-100",
                                !canEdit ? "cursor-not-allowed opacity-80" : "cursor-pointer",
                                work.priority === 'HIGH' ? "bg-rose-50 text-rose-600" : 
                                work.priority === 'MEDIUM' ? "bg-blue-50 text-blue-600" : "bg-slate-50 text-slate-600"
                              )}
                            >
                              <option value="LOW">Low Priority</option>
                              <option value="MEDIUM">Medium Priority</option>
                              <option value="HIGH">High Priority</option>
                            </select>
                          </div>
                          <div className="flex-1">
                            <select 
                              value={work.status}
                              disabled={!canEdit}
                              onChange={async (e) => {
                                if (canEdit) {
                                  const newStatus = e.target.value.toUpperCase();
                                  try {
                                    if (newStatus === 'CANCELLED' && work.status !== 'CANCELLED') {
                                      await updateStockByGlobal(work.size, work.gsm, work.qty);
                                      toast.success(`Restored ${work.qty} units to Main Inventory`);
                                    } else if (work.status === 'CANCELLED' && newStatus !== 'CANCELLED') {
                                      await updateStockByGlobal(work.size, work.gsm, -work.qty);
                                      toast.info(`Deducted ${work.qty} units from Main Inventory`);
                                    }
                                    await updateDoc(doc(db, 'pendingWorks', work.id), { status: newStatus });
                                    logAction(`Updated status for work ${work.workName} to ${newStatus}`);
                                  } catch (error) {
                                    handleFirestoreError(error, OperationType.UPDATE, `pendingWorks/${work.id}`);
                                  }
                                }
                              }}
                              className={cn(
                                "w-full text-[10px] font-bold uppercase px-3 py-2 rounded-xl focus:outline-none border border-slate-100",
                                !canEdit ? "cursor-not-allowed opacity-80" : "cursor-pointer",
                                work.status === 'CUTTING' ? "bg-amber-50 text-amber-700" :
                                work.status === 'CUTTING FINISHED' ? "bg-blue-50 text-blue-700" :
                                work.status === 'PRINTING' ? "bg-purple-50 text-purple-700" :
                                work.status === 'PACKING' ? "bg-indigo-50 text-indigo-700" :
                                work.status === 'OUT OF STOCK' ? "bg-rose-50 text-rose-700" :
                                work.status === 'ORDER PLACED' ? "bg-cyan-50 text-cyan-700" :
                                work.status === 'WAITING FOR REEL' ? "bg-yellow-50 text-yellow-700" :
                                work.status === 'CANCELLED' ? "bg-slate-200 text-slate-500 line-through" :
                                "bg-slate-50 text-slate-600"
                              )}
                            >
                              <option value="CUTTING">Cutting</option>
                              <option value="CUTTING FINISHED">Cutting Finished</option>
                              <option value="PRINTING">Printing</option>
                              <option value="PACKING">Packing</option>
                              <option value="OUT OF STOCK">Out of Stock</option>
                              <option value="ORDER PLACED">Order Placed</option>
                              <option value="WAITING FOR REEL">Waiting for Reel</option>
                              <option value="PENDING">Pending</option>
                              <option value="CANCELLED">Cancelled</option>
                              <option value="OTHER">Other</option>
                            </select>
                          </div>
                        </div>

                        {work.remarks && (
                          <div className="p-3 bg-slate-50 rounded-xl text-[10px] text-slate-500 italic">
                            {work.remarks}
                          </div>
                        )}

                        <div className="flex items-center justify-end gap-2 pt-2">
                          {canEdit ? (
                            <>
                              <button 
                                onClick={() => handleDeletePendingWork(work)}
                                className="flex items-center gap-1 px-3 py-2 text-rose-600 hover:bg-rose-50 rounded-xl transition-colors border border-rose-200 text-[10px] font-bold uppercase tracking-widest"
                                title="Delete & Restore Stock"
                              >
                                <Trash2 size={14} /> DELETE & RESTORE
                              </button>
                              <button 
                                onClick={() => setEditingPendingWork({ ...work })}
                                className="flex items-center gap-2 px-4 py-2 text-slate-600 hover:bg-slate-100 rounded-xl transition-colors border border-slate-200 text-[10px] font-bold uppercase tracking-widest"
                              >
                                <Edit2 size={14} /> EDIT WORK
                              </button>
                            </>
                          ) : (
                            <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">READ ONLY</span>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Mark Delivered Modal */}
              <AnimatePresence>
                {deliveringWork && (
                  <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-white rounded-[40px] shadow-2xl w-full max-w-sm overflow-hidden"
                    >
                      <div className="bg-emerald-600 p-6 flex items-center gap-3 text-white">
                        <Truck size={24} />
                        <h3 className="text-lg font-bold uppercase tracking-widest">MARK DELIVERED</h3>
                      </div>
                      <div className="p-8 space-y-6">
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Delivery Date</label>
                          <div className="relative">
                            <input 
                              type="date" 
                              value={deliveryFormData.deliveryDate}
                              onChange={(e) => setDeliveryFormData({ ...deliveryFormData, deliveryDate: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all pr-14"
                            />
                            <Calendar className="absolute right-6 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Vehicle Number</label>
                          <input 
                            type="text" 
                            value={deliveryFormData.vehicleNumber}
                            onChange={(e) => setDeliveryFormData({ ...deliveryFormData, vehicleNumber: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Delivery Location</label>
                          <input 
                            type="text" 
                            placeholder="E.G. AKP"
                            value={deliveryFormData.deliveryLocation}
                            onChange={(e) => setDeliveryFormData({ ...deliveryFormData, deliveryLocation: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all"
                          />
                        </div>

                        <div className="space-y-4 pt-4">
                          <button 
                            disabled={isDelivering}
                            onClick={async () => {
                              setIsDelivering(true);
                              const success = await handleDeliverWork(deliveringWork, deliveryFormData);
                              if (success) {
                                toast.success(`"${deliveringWork.workName}" delivered successfully!`);
                                setDeliveringWork(null);
                                setDeliveryFormData({ 
                                  vehicleNumber: 'KL65S7466', 
                                  deliveryLocation: 'AKP',
                                  deliveryDate: new Date().toISOString().split('T')[0]
                                });
                              }
                              setIsDelivering(false);
                            }}
                            className="w-full bg-emerald-600 text-white py-5 rounded-3xl font-bold text-sm uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {isDelivering ? (
                              <div className="flex items-center justify-center gap-2">
                                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                PROCESSING...
                              </div>
                            ) : 'CONFIRM RELEASE'}
                          </button>
                          <button 
                            disabled={isDelivering}
                            onClick={() => setDeliveringWork(null)}
                            className="w-full text-slate-400 font-bold text-[10px] uppercase tracking-widest hover:text-slate-600 transition-colors py-2 text-center"
                          >
                            DISMISS
                          </button>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>

              {/* Edit Pending Work Modal */}
              <AnimatePresence>
                {editingPendingWork && (
                  <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
                    <motion.div 
                      initial={{ opacity: 0, scale: 0.95 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.95 }}
                      className="bg-white rounded-[40px] shadow-2xl w-full max-w-3xl overflow-hidden"
                    >
                      <div className="bg-[#0f2a43] p-6 flex items-center justify-between text-white">
                        <div className="flex items-center gap-3">
                          <Edit2 size={20} />
                          <h3 className="text-lg font-bold uppercase tracking-widest">EDIT PENDING WORK</h3>
                        </div>
                        <button 
                          onClick={() => setEditingPendingWork(null)}
                          className="p-2 hover:bg-white/10 rounded-xl transition-colors"
                        >
                          <X size={20} />
                        </button>
                      </div>
                      <div className="p-8 space-y-6">
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Date</label>
                            <input 
                              type="text" 
                              value={editingPendingWork.date}
                              onChange={(e) => setEditingPendingWork({ ...editingPendingWork, date: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Company</label>
                            <input 
                              type="text" 
                              value={editingPendingWork.company}
                              onChange={(e) => setEditingPendingWork({ ...editingPendingWork, company: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Size</label>
                            <input 
                              type="text" 
                              value={editingPendingWork.size}
                              onChange={(e) => setEditingPendingWork({ ...editingPendingWork, size: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">GSM</label>
                            <input 
                              type="text" 
                              value={editingPendingWork.gsm}
                              onChange={(e) => setEditingPendingWork({ ...editingPendingWork, gsm: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Item Code</label>
                            <input 
                              type="text" 
                              value={editingPendingWork.itemCode}
                              onChange={(e) => setEditingPendingWork({ ...editingPendingWork, itemCode: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold text-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                          </div>
                          <div className="space-y-2 col-span-2 bg-blue-50/50 p-4 rounded-2xl border border-blue-100">
                            <div className="flex items-center justify-between">
                              <label className="text-[10px] font-black text-blue-900 uppercase tracking-widest">
                                Work Quantity ({editingPendingWork.unit || 'GROSS'})
                              </label>
                              {(() => {
                                const orig = pendingWorks.find(w => w.id === editingPendingWork.id);
                                if (!orig) return null;
                                return (
                                  <span className="text-[11px] font-bold text-slate-500">
                                    Original Qty: <strong className="text-slate-800">{orig.qty}</strong>
                                  </span>
                                );
                              })()}
                            </div>

                            {/* Direct Input with Minus & Plus Buttons */}
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  const cur = parseInt(editingPendingWork.qty) || 0;
                                  const next = Math.max(0, cur - 1);
                                  setEditingPendingWork({ ...editingPendingWork, qty: next });
                                }}
                                className="w-11 h-11 bg-white border-2 border-blue-200 text-blue-600 rounded-xl flex items-center justify-center font-black text-lg hover:bg-blue-100 active:scale-95 transition-all shadow-xs cursor-pointer select-none shrink-0"
                                title="Decrease Quantity (-1)"
                              >
                                <Minus size={20} />
                              </button>

                              <div className="relative flex-1">
                                <input 
                                  type="number" 
                                  value={editingPendingWork.qty}
                                  onChange={(e) => setEditingPendingWork({ ...editingPendingWork, qty: parseInt(e.target.value) || 0 })}
                                  className="w-full bg-white border-2 border-blue-200 focus:border-blue-500 rounded-xl px-4 py-2.5 text-center text-lg font-black text-slate-900 focus:outline-none focus:ring-4 focus:ring-blue-500/15 transition-all"
                                />
                              </div>

                              <button
                                type="button"
                                onClick={() => {
                                  const cur = parseInt(editingPendingWork.qty) || 0;
                                  setEditingPendingWork({ ...editingPendingWork, qty: cur + 1 });
                                }}
                                className="w-11 h-11 bg-white border-2 border-blue-200 text-blue-600 rounded-xl flex items-center justify-center font-black text-lg hover:bg-blue-100 active:scale-95 transition-all shadow-xs cursor-pointer select-none shrink-0"
                                title="Increase Quantity (+1)"
                              >
                                <Plus size={20} />
                              </button>
                            </div>

                            {/* Presets */}
                            <div className="flex items-center justify-between gap-1 pt-0.5">
                              <div className="flex items-center gap-1">
                                {[-100, -10, -1].map(amt => (
                                  <button
                                    key={amt}
                                    type="button"
                                    onClick={() => {
                                      const cur = parseInt(editingPendingWork.qty) || 0;
                                      const next = Math.max(0, cur + amt);
                                      setEditingPendingWork({ ...editingPendingWork, qty: next });
                                    }}
                                    className="px-2.5 py-1 text-[11px] font-black bg-white hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg transition-colors cursor-pointer active:scale-95 shadow-2xs"
                                  >
                                    {amt}
                                  </button>
                                ))}
                              </div>
                              <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-widest hidden sm:inline">
                                Adjust
                              </span>
                              <div className="flex items-center gap-1">
                                {[+1, +10, +100].map(amt => (
                                  <button
                                    key={amt}
                                    type="button"
                                    onClick={() => {
                                      const cur = parseInt(editingPendingWork.qty) || 0;
                                      setEditingPendingWork({ ...editingPendingWork, qty: cur + amt });
                                    }}
                                    className="px-2.5 py-1 text-[11px] font-black bg-white hover:bg-blue-100 text-blue-700 border border-blue-200 rounded-lg transition-colors cursor-pointer active:scale-95 shadow-2xs"
                                  >
                                    +{amt}
                                  </button>
                                ))}
                              </div>
                            </div>

                            {/* Inventory Impact Banner */}
                            {(() => {
                              const orig = pendingWorks.find(w => w.id === editingPendingWork.id);
                              if (!orig) return null;
                              const origQty = Number(orig.qty) || 0;
                              const curQty = Number(editingPendingWork.qty) || 0;
                              const diff = origQty - curQty;
                              if (diff > 0) {
                                return (
                                  <div className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200/80 flex items-center justify-between">
                                    <span>↑ Restores +{diff} {editingPendingWork.unit || 'units'} to Main Inventory</span>
                                    <span className="text-[10px] font-black bg-emerald-100 px-2 py-0.5 rounded-md">Restoring</span>
                                  </div>
                                );
                              } else if (diff < 0) {
                                return (
                                  <div className="text-[11px] font-bold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-xl border border-amber-200/80 flex items-center justify-between">
                                    <span>↓ Deducts {Math.abs(diff)} {editingPendingWork.unit || 'units'} from Main Inventory</span>
                                    <span className="text-[10px] font-black bg-amber-100 px-2 py-0.5 rounded-md">Deducting</span>
                                  </div>
                                );
                              }
                              return (
                                <p className="text-[10px] font-medium text-slate-500 mt-0.5 text-center">
                                  ✓ Quantity matches original recorded balance
                                </p>
                              );
                            })()}
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Status</label>
                            <select 
                              value={editingPendingWork.status || 'CUTTING'}
                              onChange={(e) => setEditingPendingWork({ ...editingPendingWork, status: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            >
                              <option value="CUTTING">Cutting</option>
                              <option value="CUTTING FINISHED">Cutting Finished</option>
                              <option value="PRINTING">Printing</option>
                              <option value="PACKING">Packing</option>
                              <option value="OUT OF STOCK">Out of Stock</option>
                              <option value="ORDER PLACED">Order Placed</option>
                              <option value="WAITING FOR REEL">Waiting for Reel</option>
                              <option value="PENDING">Pending</option>
                              <option value="CANCELLED">Cancelled</option>
                              <option value="OTHER">Other</option>
                            </select>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Unit</label>
                            <select 
                              value={editingPendingWork.unit}
                              onChange={(e) => setEditingPendingWork({ ...editingPendingWork, unit: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            >
                              <option value="CUTTING">Cutting</option>
                              <option value="PRINTING">Printing</option>
                              <option value="PACKING">Packing</option>
                            </select>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Sheets (Override)</label>
                            <input 
                              type="number" 
                              value={editingPendingWork.sheets}
                              onChange={(e) => setEditingPendingWork({ ...editingPendingWork, sheets: parseInt(e.target.value) || 0 })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                          </div>
                        </div>
                        <div className="space-y-1.5">
                          <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Work Name</label>
                          <input 
                            type="text" 
                            value={editingPendingWork.workName}
                            onChange={(e) => setEditingPendingWork({ ...editingPendingWork, workName: e.target.value })}
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-6">
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Cut Size</label>
                            <input 
                              type="text" 
                              value={editingPendingWork.cutSize}
                              onChange={(e) => setEditingPendingWork({ ...editingPendingWork, cutSize: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Remarks</label>
                            <input 
                              type="text" 
                              value={editingPendingWork.remarks}
                              onChange={(e) => setEditingPendingWork({ ...editingPendingWork, remarks: e.target.value })}
                              className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                            />
                          </div>
                        </div>

                        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-6 border-t border-slate-100">
                          <button 
                            type="button"
                            onClick={() => handleDeletePendingWork(editingPendingWork)}
                            className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-3.5 rounded-2xl text-xs font-bold uppercase tracking-wider text-rose-600 bg-rose-50 hover:bg-rose-100 transition-all border border-rose-200"
                            title="Delete and restore stock to main inventory"
                          >
                            <Trash2 size={16} />
                            Delete & Restore Stock
                          </button>

                          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
                            <button 
                              onClick={() => setEditingPendingWork(null)}
                              className="text-slate-400 font-bold text-xs uppercase tracking-widest hover:text-slate-600 transition-colors px-4 py-2"
                            >
                              Cancel
                            </button>
                            <button 
                              onClick={async () => {
                                try {
                                  const originalWork = pendingWorks.find(w => w.id === editingPendingWork.id);
                                  const origQty = originalWork ? (Number(originalWork.qty) || 0) : 0;
                                  const newQty = Number(editingPendingWork.qty) || 0;
                                  const origStatus = originalWork?.status || 'PENDING';
                                  const newStatus = editingPendingWork.status || origStatus;

                                  if (origStatus === 'CANCELLED' && newStatus !== 'CANCELLED') {
                                    // Reactivated: deduct newQty from inventory
                                    if (newQty > 0) {
                                      await updateStockByGlobal(editingPendingWork.size, editingPendingWork.gsm, -newQty);
                                      toast.info(`Deducted ${newQty} units from Main Inventory (Work Reactivated)`);
                                    }
                                  } else if (origStatus !== 'CANCELLED' && newStatus === 'CANCELLED') {
                                    // Cancelled: restore origQty back to inventory
                                    if (origQty > 0) {
                                      await updateStockByGlobal(originalWork.size, originalWork.gsm, origQty);
                                      toast.success(`Restored ${origQty} units to Main Inventory (Work Cancelled)`);
                                    }
                                  } else if (newStatus !== 'CANCELLED') {
                                    // Both active: check SKU and qty
                                    const sameSku = originalWork && 
                                      String(originalWork.size || '').trim() === String(editingPendingWork.size || '').trim() && 
                                      String(originalWork.gsm || '').toUpperCase().trim() === String(editingPendingWork.gsm || '').toUpperCase().trim();

                                    if (sameSku) {
                                      const delta = origQty - newQty;
                                      if (delta !== 0) {
                                        await updateStockByGlobal(editingPendingWork.size, editingPendingWork.gsm, delta);
                                        if (delta > 0) {
                                          toast.success(`Restored +${delta} units to Main Inventory`);
                                        } else {
                                          toast.info(`Deducted ${Math.abs(delta)} units from Main Inventory`);
                                        }
                                      }
                                    } else if (originalWork) {
                                      // SKU changed: restore old SKU inventory, deduct new SKU inventory
                                      if (origQty > 0) {
                                        await updateStockByGlobal(originalWork.size, originalWork.gsm, origQty);
                                      }
                                      if (newQty > 0) {
                                        await updateStockByGlobal(editingPendingWork.size, editingPendingWork.gsm, -newQty);
                                      }
                                      toast.success(`Updated stock in Main Inventory for modified Size/GSM`);
                                    }
                                  }

                                  let cleanStatus = (editingPendingWork.status || 'CUTTING').toString().trim().toUpperCase();
                                  if (cleanStatus === 'DELIVERED') {
                                    cleanStatus = 'CUTTING';
                                  }

                                  const workToUpdate = {
                                    ...editingPendingWork,
                                    status: cleanStatus
                                  };

                                  await updateDoc(doc(db, 'pendingWorks', editingPendingWork.id), workToUpdate);
                                  await logAction(`Updated pending work: ${editingPendingWork.workName} (Qty: ${newQty})`);
                                  toast.success(`Pending work updated successfully`);
                                  setEditingPendingWork(null);
                                } catch (error) {
                                  handleFirestoreError(error, OperationType.UPDATE, `pendingWorks/${editingPendingWork.id}`);
                                }
                              }}
                              className="bg-[#0f2a43] text-white px-10 py-3.5 rounded-2xl font-bold text-xs uppercase tracking-widest hover:bg-slate-800 transition-all shadow-lg shadow-blue-900/20"
                            >
                              Update Record
                            </button>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  </div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {activeTab === 'Reorder Alerts' && (
            <motion.div
              key="alerts"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              {/* Alerts Header */}
              <div className="flex flex-col lg:flex-row lg:items-center gap-4 mb-6">
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setActiveTab('Dashboard')}
                    className="flex items-center gap-1 text-slate-600 hover:text-slate-900 transition-colors font-bold text-sm"
                  >
                    <ChevronRight className="rotate-180" size={20} />
                    Back
                  </button>
                  <div className="flex items-center gap-2 ml-2 lg:ml-4">
                    <AlertTriangle className="text-[#d32f2f]" size={24} />
                    <h2 className="text-lg lg:text-xl font-black text-[#d32f2f] tracking-tight uppercase">REORDER ALERTS</h2>
                  </div>
                </div>
                
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 lg:ml-auto w-full lg:w-auto">
                  <div className="relative flex-1 lg:w-72">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                    <input 
                      type="text" 
                      placeholder="Search alerts..."
                      value={searchAlertsQuery}
                      onChange={(e) => setSearchAlertsQuery(e.target.value)}
                      className="bg-white border border-slate-200 rounded-full pl-10 pr-4 py-2 text-sm w-full focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 transition-all"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button 
                      onClick={() => handleInitiateExport('pdf', 'reorderAlerts')}
                      className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-rose-600 text-white px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-rose-700 transition-all shadow-md"
                    >
                      <FileText size={16} /> PDF
                    </button>
                    <button 
                      onClick={() => handleInitiateExport('xlsx', 'reorderAlerts')}
                      className="flex-1 lg:flex-none flex items-center justify-center gap-2 bg-[#2e7d32] text-white px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-widest hover:bg-[#1b5e20] transition-all shadow-md"
                    >
                      <FileSpreadsheet size={16} /> EXCEL
                    </button>
                    <div className="bg-[#fff5f5] text-[#d32f2f] px-4 py-2 rounded-lg text-xs font-bold border border-red-100 shadow-sm whitespace-nowrap">
                      Items: {inventory.flatMap(s => s.subSections.flatMap(ss => ss.items.filter(i => i.isLow))).length}
                    </div>
                  </div>
                </div>
              </div>

              {/* Desktop Table View */}
              <div className="hidden lg:block bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-center border-collapse">
                    <thead>
                      <tr className="bg-[#d32f2f] text-white">
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider border-r border-white/20 whitespace-nowrap">SIZE</th>
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider border-r border-white/20 whitespace-nowrap">GSM</th>
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider border-r border-white/20 whitespace-nowrap">MIN</th>
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider border-r border-white/20 whitespace-nowrap">CURR</th>
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider border-r border-white/20 whitespace-nowrap">SHORT</th>
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider border-r border-white/20 whitespace-nowrap">COMPANY</th>
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider border-r border-white/20 whitespace-nowrap">ORD QTY</th>
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider border-r border-white/20 whitespace-nowrap">ORD DATE</th>
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider border-r border-white/20 whitespace-nowrap">EXP DELIVERY</th>
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider border-r border-white/20 whitespace-nowrap">STATUS</th>
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider border-r border-white/20 whitespace-nowrap">REMARKS</th>
                        <th className="px-2 py-3 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">LOG</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {inventory.flatMap(section => 
                        section.subSections.flatMap(sub => 
                          sub.items.filter(item => 
                            item.isLow && (
                              item.size.toLowerCase().includes(searchAlertsQuery.toLowerCase()) ||
                              item.gsm.toLowerCase().includes(searchAlertsQuery.toLowerCase())
                            )
                          ).map(item => ({
                            sectionTitle: section.title,
                            subTitle: sub.title,
                            item,
                            key: `${item.size}-${item.gsm}`
                          }))
                        )
                      ).length === 0 ? (
                        <tr>
                          <td colSpan={12} className="px-6 py-20 text-slate-400 font-bold uppercase tracking-widest text-xs">No reorder alerts found</td>
                        </tr>
                      ) : (
                        inventory.flatMap(section => 
                          section.subSections.flatMap(sub => 
                            sub.items.filter(item => 
                              item.isLow && (
                                item.size.toLowerCase().includes(searchAlertsQuery.toLowerCase()) ||
                                item.gsm.toLowerCase().includes(searchAlertsQuery.toLowerCase())
                              )
                            ).map(item => ({
                              sectionTitle: section.title,
                              subTitle: sub.title,
                              item,
                              key: `${item.size}-${item.gsm}`
                            }))
                          )
                        ).map((entry, idx) => {
                          const tracking = reorderDrafts[entry.key] || {
                            company: '',
                            ordQty: '0',
                            ordDate: '',
                            expDelivery: '',
                            status: 'Pending',
                            remarks: ''
                          };
                          
                          const updateField = async (field: string, value: any) => {
                            try {
                              await setDoc(doc(db, 'reorderDrafts', entry.key), {
                                ...tracking,
                                [field]: value,
                                itemKey: entry.key
                              }, { merge: true });
                            } catch (error) {
                              handleFirestoreError(error, OperationType.UPDATE, `reorderDrafts/${entry.key}`);
                            }
                          };

                          return (
                            <tr key={entry.key} className={cn("transition-colors", idx % 2 === 1 ? "bg-[#fffde7]" : "bg-white")}>
                              <td className="px-2 py-2 text-xs font-black text-slate-900 border-r border-slate-200 whitespace-nowrap">{entry.item.size}</td>
                              <td className="px-2 py-2 text-xs font-bold text-slate-800 border-r border-slate-200 whitespace-nowrap">{entry.item.gsm}</td>
                              <td className="px-2 py-2 text-xs font-bold text-slate-500 border-r border-slate-200 whitespace-nowrap">{entry.item.minQuantity || 500}</td>
                              <td className="px-2 py-2 text-xs font-black text-red-600 border-r border-slate-200 whitespace-nowrap">{entry.item.stock}</td>
                              <td className="px-2 py-2 text-xs font-black text-red-600 border-r border-slate-200 whitespace-nowrap">{(entry.item.minQuantity || 500) - entry.item.stock}</td>
                              <td className="px-2 py-2 border-r border-slate-200 whitespace-nowrap">
                                <input 
                                  type="text"
                                  value={tracking.company}
                                  onChange={(e) => updateField('company', e.target.value)}
                                  placeholder="Supplier..."
                                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-[11px] focus:outline-none focus:border-red-500"
                                />
                              </td>
                              <td className="px-2 py-2 border-r border-slate-200 whitespace-nowrap">
                                <input 
                                  type="text"
                                  value={tracking.ordQty}
                                  onChange={(e) => updateField('ordQty', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-[11px] text-center focus:outline-none focus:border-red-500"
                                />
                              </td>
                              <td className="px-2 py-2 border-r border-slate-200 whitespace-nowrap">
                                <div className="relative">
                                  <input 
                                    type="date"
                                    value={tracking.ordDate}
                                    onChange={(e) => updateField('ordDate', e.target.value)}
                                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-[11px] focus:outline-none focus:border-red-500 appearance-none"
                                  />
                                  <Calendar className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={12} />
                                </div>
                              </td>
                              <td className="px-2 py-2 border-r border-slate-200 whitespace-nowrap">
                                <div className="relative">
                                  <input 
                                    type="date"
                                    value={tracking.expDelivery}
                                    onChange={(e) => updateField('expDelivery', e.target.value)}
                                    className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-[11px] focus:outline-none focus:border-red-500 appearance-none"
                                  />
                                  <Calendar className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={12} />
                                </div>
                              </td>
                              <td className="px-2 py-2 border-r border-slate-200 whitespace-nowrap">
                                <select 
                                  value={tracking.status}
                                  onChange={(e) => updateField('status', e.target.value)}
                                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-[11px] font-bold focus:outline-none focus:border-red-500"
                                >
                                  <option>Pending</option>
                                  <option>Ordered</option>
                                  <option>Shipped</option>
                                  <option>Delivered</option>
                                </select>
                              </td>
                              <td className="px-2 py-2 border-r border-slate-200 whitespace-nowrap">
                                <input 
                                  type="text"
                                  value={tracking.remarks}
                                  onChange={(e) => updateField('remarks', e.target.value)}
                                  placeholder="Notes..."
                                  className="w-full bg-white border border-slate-300 rounded px-2 py-1 text-[11px] focus:outline-none focus:border-red-500"
                                />
                              </td>
                              <td className="px-2 py-2 whitespace-nowrap">
                                <button 
                                  onClick={() => handleSaveReorder(entry.key, entry.item)}
                                  className="p-1.5 bg-[#7b1fa2] text-white rounded hover:bg-[#6a1b9a] transition-colors shadow-sm"
                                >
                                  <Save size={16} />
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Card View */}
              <div className="lg:hidden space-y-4">
                {inventory.flatMap(section => 
                  section.subSections.flatMap(sub => 
                    sub.items.filter(item => 
                      item.isLow && (
                        item.size.toLowerCase().includes(searchAlertsQuery.toLowerCase()) ||
                        item.gsm.toLowerCase().includes(searchAlertsQuery.toLowerCase())
                      )
                    ).map(item => ({
                      sectionTitle: section.title,
                      subTitle: sub.title,
                      item,
                      key: `${item.size}-${item.gsm}`
                    }))
                  )
                ).length === 0 ? (
                  <div className="bg-white p-12 text-center rounded-2xl border border-slate-200">
                    <p className="text-slate-400 font-bold uppercase tracking-widest text-xs">No reorder alerts found</p>
                  </div>
                ) : (
                  inventory.flatMap(section => 
                    section.subSections.flatMap(sub => 
                      sub.items.filter(item => 
                        item.isLow && (
                          item.size.toLowerCase().includes(searchAlertsQuery.toLowerCase()) ||
                          item.gsm.toLowerCase().includes(searchAlertsQuery.toLowerCase())
                        )
                      ).map(item => ({
                        sectionTitle: section.title,
                        subTitle: sub.title,
                        item,
                        key: `${item.size}-${item.gsm}`
                      }))
                    )
                  ).map((entry) => {
                    const tracking = reorderDrafts[entry.key] || {
                      company: '',
                      ordQty: '0',
                      ordDate: '',
                      expDelivery: '',
                      status: 'Pending',
                      remarks: ''
                    };
                    
                    const updateField = async (field: string, value: any) => {
                      try {
                        await setDoc(doc(db, 'reorderDrafts', entry.key), {
                          ...tracking,
                          [field]: value,
                          itemKey: entry.key
                        }, { merge: true });
                      } catch (error) {
                        handleFirestoreError(error, OperationType.UPDATE, `reorderDrafts/${entry.key}`);
                      }
                    };

                    return (
                      <div key={entry.key} className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                        <div className="bg-[#d32f2f] px-4 py-3 flex justify-between items-center">
                          <div>
                            <span className="text-white font-black text-sm">{entry.item.size}</span>
                            <span className="text-white/70 text-[10px] font-bold ml-2 uppercase tracking-widest">{entry.item.gsm} GSM</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="text-white/70 text-[10px] font-bold uppercase">Stock:</span>
                            <span className="text-white font-black text-sm">{entry.item.stock}</span>
                          </div>
                        </div>
                        
                        <div className="p-4 space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100">
                              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-1">Min Quantity</p>
                              <p className="text-sm font-bold text-slate-700">{entry.item.minQuantity || 500}</p>
                            </div>
                            <div className="bg-rose-50 p-3 rounded-xl border border-rose-100">
                              <p className="text-[9px] font-bold text-rose-400 uppercase tracking-widest mb-1">Shortage</p>
                              <p className="text-sm font-black text-rose-600">{(entry.item.minQuantity || 500) - entry.item.stock}</p>
                            </div>
                          </div>

                          <div className="space-y-3">
                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Supplier / Company</label>
                              <input 
                                type="text"
                                value={tracking.company}
                                onChange={(e) => updateField('company', e.target.value)}
                                placeholder="Enter supplier name..."
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                              />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Order Qty</label>
                                <input 
                                  type="text"
                                  value={tracking.ordQty}
                                  onChange={(e) => updateField('ordQty', e.target.value)}
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                                />
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Status</label>
                                <select 
                                  value={tracking.status}
                                  onChange={(e) => updateField('status', e.target.value)}
                                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                                >
                                  <option>Pending</option>
                                  <option>Ordered</option>
                                  <option>Shipped</option>
                                  <option>Delivered</option>
                                </select>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Order Date</label>
                                <div className="relative">
                                  <input 
                                    type="date"
                                    value={tracking.ordDate}
                                    onChange={(e) => updateField('ordDate', e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                                  />
                                </div>
                              </div>
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Exp Delivery</label>
                                <div className="relative">
                                  <input 
                                    type="date"
                                    value={tracking.expDelivery}
                                    onChange={(e) => updateField('expDelivery', e.target.value)}
                                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500"
                                  />
                                </div>
                              </div>
                            </div>

                            <div className="space-y-1">
                              <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Remarks</label>
                              <textarea 
                                rows={2}
                                value={tracking.remarks}
                                onChange={(e) => updateField('remarks', e.target.value)}
                                placeholder="Add notes..."
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500/20 focus:border-red-500 resize-none"
                              />
                            </div>
                          </div>

                          <button 
                            onClick={() => handleSaveReorder(entry.key, entry.item)}
                            className="w-full py-3 bg-[#7b1fa2] text-white rounded-xl font-bold text-xs uppercase tracking-widest hover:bg-[#6a1b9a] transition-all shadow-lg shadow-purple-500/20 flex items-center justify-center gap-2"
                          >
                            <Save size={16} /> Save Tracking Info
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </motion.div>
          )}

          {activeTab === 'Reorder History' && (
            <motion.div
              key="reorder-history"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              <div className="flex items-center gap-4 mb-2">
                <button 
                  onClick={() => setActiveTab('Dashboard')}
                  className="flex items-center gap-1 text-slate-600 hover:text-slate-900 transition-colors font-bold text-sm"
                >
                  <ChevronRight className="rotate-180" size={20} />
                  Back
                </button>
                <div className="flex items-center gap-2 ml-4">
                  <History className="text-[#7b1fa2]" size={24} />
                  <h2 className="text-xl font-black text-[#7b1fa2] tracking-tight uppercase">REORDER HISTORY</h2>
                </div>
              </div>

              <div className="bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden">
                <table className="w-full text-center border-collapse">
                  <thead>
                    <tr className="bg-[#7b1fa2] text-white">
                      <th className="px-4 py-3 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">DATE</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">SIZE</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">GSM</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">COMPANY</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">ORD QTY</th>
                      <th className="px-4 py-3 text-[10px] font-black uppercase tracking-wider whitespace-nowrap">STATUS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {reorderHistory.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-20 text-slate-400 font-bold uppercase tracking-widest text-xs">No reorder history found</td>
                      </tr>
                    ) : (
                      reorderHistory.map((entry, idx) => (
                        <tr key={entry.id} className={idx % 2 === 1 ? "bg-slate-50" : "bg-white"}>
                          <td className="px-4 py-3 text-xs font-bold text-slate-700 whitespace-nowrap">{formatDate(entry.date)}</td>
                          <td className="px-4 py-3 text-xs font-black text-slate-900 whitespace-nowrap">{entry.size}</td>
                          <td className="px-4 py-3 text-xs font-bold text-slate-700 whitespace-nowrap">{entry.gsm}</td>
                          <td className="px-4 py-3 text-xs font-bold text-slate-700 whitespace-nowrap">{entry.company}</td>
                          <td className="px-4 py-3 text-xs font-black text-slate-900 whitespace-nowrap">{entry.ordQty}</td>
                          <td className="px-4 py-3 text-xs font-bold text-slate-700 whitespace-nowrap">
                            <span className={`px-2 py-1 rounded-full text-[10px] font-black uppercase ${entry.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                              {entry.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </motion.div>
          )}

          {activeTab === 'Demand Forecast' && (
            <motion.div
              key="demand-forecast"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <DemandForecastEngine
                stockOutLogs={stockOutLogs}
                inventory={inventory}
                setActiveTab={setActiveTab}
                forecastMonth={forecastMonth}
                setForecastMonth={setForecastMonth}
                forecastYear={forecastYear}
                setForecastYear={setForecastYear}
              />
            </motion.div>
          )}

          {activeTab === 'Change Password' && (
            <ChangePasswordTab 
              currentUserId={currentUserId} 
              staffs={staffs} 
              onPasswordChanged={() => {
                logAction('Password changed successfully');
              }} 
            />
          )}

          {activeTab === 'Admin Panel' && (
            <motion.div
              key="admin-panel"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-6"
            >
              {/* Header */}
              <div className="bg-[#0a3d62] text-white p-4 lg:p-6 rounded-2xl flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-lg">
                <div className="flex items-center gap-4 lg:gap-6">
                  <button 
                    onClick={() => setActiveTab('Dashboard')}
                    className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                  >
                    <ChevronRight className="rotate-180" size={20} />
                  </button>
                  <div className="flex items-center gap-3">
                    <Shield size={24} />
                    <h1 className="text-xl lg:text-2xl font-black tracking-tight uppercase">ADMIN PANEL</h1>
                  </div>
                </div>
                <div className="flex bg-[#072a44] rounded-xl lg:rounded-full p-1 w-full lg:w-auto overflow-x-auto no-scrollbar">
                  {[
                    { name: 'Overview', icon: LayoutDashboard },
                    { name: 'Staffs', icon: Users },
                    { name: 'Approval', icon: AlertCircle, badge: approvals.filter(a => (a.type === 'User Registration' || a.type === 'Editor Update') && (a.status === 'Pending' || a.status === 'Unread')).length },
                    { name: 'Audit Log', icon: History },
                  ].map((tab) => (
                    <button 
                      key={tab.name}
                      onClick={() => setAdminTab(tab.name)}
                      className={`flex items-center gap-2 px-4 lg:px-6 py-2 lg:py-3 rounded-lg lg:rounded-full text-[10px] lg:text-xs font-black uppercase tracking-widest transition-all whitespace-nowrap relative ${
                        adminTab === tab.name 
                          ? 'bg-white text-[#0a3d62] shadow-sm' 
                          : 'text-white/70 hover:text-white'
                      }`}
                    >
                      <tab.icon size={14} /> 
                      {tab.name}
                      {tab.badge !== undefined && tab.badge > 0 && (
                        <span className="absolute -top-1 -right-1 bg-rose-500 text-white text-[8px] font-bold px-1 py-0.5 rounded-full min-w-[14px] flex items-center justify-center border border-white">
                          {tab.badge}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>

              {/* Content Area */}
              {adminTab === 'Overview' && (
                <div className="space-y-6">
                  {approvals.filter(a => a.type === 'User Registration' && a.status === 'Pending').length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-rose-50 border border-rose-200 p-4 lg:p-6 rounded-2xl lg:rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 lg:w-16 lg:h-16 bg-rose-100 rounded-xl lg:rounded-2xl flex items-center justify-center text-rose-600 shrink-0">
                          <AlertCircle size={24} />
                        </div>
                        <div>
                          <h3 className="text-sm lg:text-base font-black text-rose-900 uppercase tracking-widest">New Registration Requests</h3>
                          <p className="text-[10px] lg:text-xs text-rose-600 font-bold uppercase tracking-widest">There are {approvals.filter(a => a.type === 'User Registration' && a.status === 'Pending').length} users awaiting approval</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setAdminTab('Approval')}
                        className="w-full sm:w-auto px-6 py-3 bg-rose-600 text-white text-[10px] lg:text-xs font-black uppercase tracking-[0.2em] rounded-xl lg:rounded-2xl hover:bg-rose-700 transition-all shadow-lg shadow-rose-600/20 active:scale-95"
                      >
                        REVIEW NOW
                      </button>
                    </motion.div>
                  )}

                  {approvals.filter(a => a.type === 'Editor Update' && a.status === 'Unread').length > 0 && (
                    <motion.div 
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="bg-blue-50 border border-blue-200 p-4 lg:p-6 rounded-2xl lg:rounded-3xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 lg:w-16 lg:h-16 bg-blue-100 rounded-xl lg:rounded-2xl flex items-center justify-center text-blue-600 shrink-0">
                          <Bell size={24} />
                        </div>
                        <div>
                          <h3 className="text-sm lg:text-base font-black text-blue-900 uppercase tracking-widest">New Editor Updates</h3>
                          <p className="text-[10px] lg:text-xs text-blue-600 font-bold uppercase tracking-widest">There are {approvals.filter(a => a.type === 'Editor Update' && a.status === 'Unread').length} new changes from editors</p>
                        </div>
                      </div>
                      <button 
                        onClick={() => setAdminTab('Approval')}
                        className="w-full sm:w-auto px-6 py-3 bg-blue-600 text-white text-[10px] lg:text-xs font-black uppercase tracking-[0.2em] rounded-xl lg:rounded-2xl hover:bg-blue-700 transition-all shadow-lg shadow-blue-600/20 active:scale-95"
                      >
                        VIEW UPDATES
                      </button>
                    </motion.div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
                    {[
                      { icon: Users, title: 'SYSTEM STAFF', value: staffs.length.toString(), sub: 'AUTHENTICATED', color: 'text-blue-600', bg: 'bg-blue-50' },
                      { icon: AlertCircle, title: 'PENDING IDENTITY', value: approvals.filter(a => a.status === 'Pending').length.toString(), sub: 'AWAITING VERIFICATION', color: 'text-amber-600', bg: 'bg-amber-50' },
                      { icon: Database, title: 'ASSET SKUS', value: '145', sub: 'LIVE RECORDS', color: 'text-emerald-600', bg: 'bg-emerald-50' },
                      { icon: Activity, title: 'OPERATIONS', value: auditLogs.length.toString(), sub: 'TOTAL LOGS', color: 'text-indigo-600', bg: 'bg-indigo-50' },
                    ].map((stat) => (
                      <div key={stat.title} className="bg-white p-6 lg:p-8 rounded-2xl lg:rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4 lg:gap-6">
                        <div className={`w-12 h-12 lg:w-16 lg:h-16 ${stat.bg} ${stat.color} rounded-xl lg:rounded-2xl flex items-center justify-center shrink-0`}>
                          <stat.icon size={24} />
                        </div>
                        <div>
                          <p className="text-[8px] lg:text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.title}</p>
                          <h2 className="text-2xl lg:text-4xl font-black text-slate-900 tracking-tight">{stat.value}</h2>
                          <p className="text-[8px] lg:text-[10px] font-black text-slate-500 uppercase tracking-widest">{stat.sub}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {adminTab === 'Staffs' && (
                <div className="bg-white p-4 lg:p-8 rounded-2xl lg:rounded-3xl border border-slate-100 shadow-sm">
                  <h3 className="text-lg font-black text-slate-800 uppercase mb-6">Staff Management</h3>
                  
                  {/* Desktop Table */}
                  <div className="hidden lg:block">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-slate-400 uppercase tracking-widest">
                          <th className="pb-4">Name</th>
                          <th className="pb-4">Role</th>
                          <th className="pb-4">Pages</th>
                          <th className="pb-4">Status</th>
                          <th className="pb-4">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {staffs.map(staff => (
                          <tr key={staff.id} className="border-t border-slate-100">
                            <td className="py-4 font-bold">{staff.name}</td>
                            <td className="py-4">
                              <select 
                                value={staff.role}
                                disabled={!isAdmin}
                                onChange={async (e) => {
                                  if (isAdmin) {
                                    try {
                                      await updateDoc(doc(db, 'staffs', staff.id), { role: e.target.value });
                                      logAction(`Updated staff role for ${staff.name}`);
                                    } catch (error) {
                                      handleFirestoreError(error, OperationType.UPDATE, `staffs/${staff.id}`);
                                    }
                                  }
                                }}
                                className={cn(
                                  "bg-transparent font-bold text-slate-800 outline-none transition-colors",
                                  isAdmin ? "cursor-pointer hover:text-blue-600" : "cursor-not-allowed opacity-80"
                                )}
                              >
                                {roles.map(role => (
                                  <option key={role.id} value={role.name}>{role.name}</option>
                                ))}
                              </select>
                            </td>
                            <td className="py-4">
                              <div className="relative group">
                                <button 
                                  disabled={!isAdmin}
                                  className={cn(
                                    "text-[10px] font-bold text-slate-600 border border-slate-200 px-2 py-1 rounded-lg flex items-center gap-1",
                                    isAdmin ? "hover:border-blue-300 hover:text-blue-600" : "opacity-50 cursor-not-allowed"
                                  )}
                                >
                                  {staff.pages?.length || 0} Pages <ChevronDown size={10} />
                                </button>
                                {isAdmin && (
                                  <div className="absolute left-0 top-full mt-1 w-max bg-white border border-slate-100 shadow-xl rounded-xl p-2 z-50 hidden group-hover:block">
                                    {['Dashboard', 'Inventory', 'Movement', 'Planning', 'Tools', 'Admin'].map(page => (
                                      <label key={page} className="flex items-center gap-2 p-1.5 hover:bg-slate-50 rounded-lg cursor-pointer text-[10px] font-bold text-slate-600">
                                        <input 
                                          type="checkbox"
                                          checked={staff.pages?.includes(page)}
                                          onChange={async (e) => {
                                            const newPages = e.target.checked 
                                              ? [...(staff.pages || []), page]
                                              : (staff.pages || []).filter(p => p !== page);
                                            try {
                                              await updateDoc(doc(db, 'staffs', staff.id), { pages: newPages });
                                              logAction(`Updated staff pages for ${staff.name}`);
                                            } catch (error) {
                                              handleFirestoreError(error, OperationType.UPDATE, `staffs/${staff.id}`);
                                            }
                                          }}
                                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        {page}
                                      </label>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </td>
                            <td className="py-4">{staff.status}</td>
                            <td className="py-4">
                              {isAdmin ? (
                                <button onClick={async () => {
                                  try {
                                    await deleteDoc(doc(db, 'staffs', staff.id));
                                    logAction(`Removed staff member ${staff.name}`);
                                  } catch (error) {
                                    handleFirestoreError(error, OperationType.DELETE, `staffs/${staff.id}`);
                                  }
                                }} className="text-rose-500 hover:text-rose-700">
                                  <Trash2 size={16} />
                                </button>
                              ) : (
                                <span className="text-[8px] font-black text-slate-300 uppercase tracking-widest">READ ONLY</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Mobile Cards */}
                  <div className="lg:hidden space-y-4">
                    {staffs.map(staff => (
                      <div key={staff.id} className="p-4 border border-slate-100 rounded-xl space-y-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-slate-900">{staff.name}</h4>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{staff.status}</p>
                          </div>
                          {isAdmin && (
                            <button onClick={async () => {
                              try {
                                await deleteDoc(doc(db, 'staffs', staff.id));
                                logAction(`Removed staff member ${staff.name}`);
                              } catch (error) {
                                handleFirestoreError(error, OperationType.DELETE, `staffs/${staff.id}`);
                              }
                            }} className="text-rose-500 p-2 hover:bg-rose-50 rounded-lg transition-colors">
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">ROLE</p>
                            <select 
                              value={staff.role}
                              disabled={!isAdmin}
                              onChange={async (e) => {
                                if (isAdmin) {
                                  try {
                                    await updateDoc(doc(db, 'staffs', staff.id), { role: e.target.value });
                                    logAction(`Updated staff role for ${staff.name}`);
                                  } catch (error) {
                                    handleFirestoreError(error, OperationType.UPDATE, `staffs/${staff.id}`);
                                  }
                                }
                              }}
                              className="w-full bg-slate-50 p-2 rounded-lg font-bold text-xs text-slate-800 outline-none"
                            >
                              {roles.map(role => (
                                <option key={role.id} value={role.name}>{role.name}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">PAGES</p>
                            <div className="relative group">
                              <button 
                                disabled={!isAdmin}
                                className="w-full bg-slate-50 p-2 rounded-lg font-bold text-xs text-slate-800 flex items-center justify-between"
                              >
                                {staff.pages?.length || 0} Pages <ChevronDown size={10} />
                              </button>
                              {isAdmin && (
                                <div className="absolute right-0 bottom-full mb-1 w-48 bg-white border border-slate-100 shadow-xl rounded-xl p-2 z-50 hidden group-hover:block">
                                  {['Dashboard', 'Inventory', 'Movement', 'Planning', 'Tools', 'Admin'].map(page => (
                                    <label key={page} className="flex items-center gap-2 p-1.5 hover:bg-slate-50 rounded-lg cursor-pointer text-[10px] font-bold text-slate-600">
                                      <input 
                                        type="checkbox"
                                        checked={staff.pages?.includes(page)}
                                        onChange={async (e) => {
                                          const newPages = e.target.checked 
                                            ? [...(staff.pages || []), page]
                                            : (staff.pages || []).filter(p => p !== page);
                                          try {
                                            await updateDoc(doc(db, 'staffs', staff.id), { pages: newPages });
                                            logAction(`Updated staff pages for ${staff.name}`);
                                          } catch (error) {
                                            handleFirestoreError(error, OperationType.UPDATE, `staffs/${staff.id}`);
                                          }
                                        }}
                                        className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                      />
                                      {page}
                                    </label>
                                  ))}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {adminTab === 'Approval' && (
                <div className="space-y-8">
                  <div className="bg-white p-4 lg:p-8 rounded-2xl lg:rounded-3xl border border-slate-100 shadow-sm">
                    <h3 className="text-lg font-black text-slate-800 uppercase mb-6">Pending Registrations</h3>
                    
                    {/* Desktop Table */}
                    <div className="hidden lg:block">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-slate-400 uppercase tracking-widest">
                            <th className="pb-4">NAME</th>
                            <th className="pb-4">ROLE</th>
                            <th className="pb-4">PAGES</th>
                            <th className="pb-4">STATUS</th>
                            <th className="pb-4">ACTION</th>
                          </tr>
                        </thead>
                        <tbody>
                          {approvals.filter(a => a.type === 'User Registration').map(approval => (
                            <tr key={approval.id} className="border-t border-slate-100">
                              <td className="py-4 font-bold">{approval.username}</td>
                              <td className="py-4">
                                <select 
                                  value={approval.role || roles[0]?.name || 'User'} 
                                  onChange={async (e) => {
                                    try {
                                      await updateDoc(doc(db, 'registrations', approval.id), { role: e.target.value });
                                    } catch (error) {
                                      handleFirestoreError(error, OperationType.UPDATE, `registrations/${approval.id}`);
                                    }
                                  }}
                                  className="p-2 rounded-lg border border-slate-200"
                                >
                                  {roles.map(role => (
                                    <option key={role.id} value={role.name}>{role.name}</option>
                                  ))}
                                </select>
                              </td>
                              <td className="py-4">
                                <div className="relative">
                                  <button 
                                    onClick={() => setOpenApprovalDropdownId(openApprovalDropdownId === approval.id ? null : approval.id)}
                                    className="text-[10px] font-bold text-slate-600 border border-slate-200 px-2 py-1 rounded-lg flex items-center gap-1 hover:border-blue-300 hover:text-blue-600"
                                  >
                                    {approval.pageAccess?.length || 0} Pages <ChevronDown size={10} />
                                  </button>
                                  {openApprovalDropdownId === approval.id && (
                                    <div className="absolute left-0 top-full mt-1 w-max bg-white border border-slate-100 shadow-xl rounded-xl p-2 z-50">
                                      {['Dashboard', 'Inventory', 'Movement', 'Planning', 'Tools', 'Admin'].map(page => (
                                        <label key={page} className="flex items-center gap-2 p-1.5 hover:bg-slate-50 rounded-lg cursor-pointer text-[10px] font-bold text-slate-600">
                                          <input 
                                            type="checkbox" 
                                            checked={approval.pageAccess?.includes(page)}
                                            onChange={async (e) => {
                                              const newPages = e.target.checked 
                                                ? [...(approval.pageAccess || []), page]
                                                : (approval.pageAccess || []).filter((p: string) => p !== page);
                                              try {
                                                await updateDoc(doc(db, 'registrations', approval.id), { pageAccess: newPages });
                                              } catch (error) {
                                                handleFirestoreError(error, OperationType.UPDATE, `registrations/${approval.id}`);
                                              }
                                            }}
                                            className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                          />
                                          {page}
                                        </label>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              </td>
                              <td className="py-4">{approval.status}</td>
                              <td className="py-4 flex gap-2">
                                {approval.status === 'Pending' && (
                                  <>
                                    <button 
                                      onClick={async () => {
                                        try {
                                          await updateDoc(doc(db, 'registrations', approval.id), { status: 'Approved' });
                                          await addDoc(collection(db, 'staffs'), {
                                            uid: approval.id, // Using registration ID as temporary UID
                                            name: approval.username,
                                            username: approval.username,
                                            password: approval.password,
                                            role: approval.role || roles[0]?.name || 'User',
                                            status: 'Active',
                                            pages: approval.pageAccess || ['Dashboard'],
                                            createdAt: Timestamp.now()
                                          });
                                          logAction(`Approved registration for ${approval.username}`);
                                        } catch (error) {
                                          handleFirestoreError(error, OperationType.WRITE, 'registrations/staffs');
                                        }
                                      }} 
                                      className="text-emerald-500 hover:text-emerald-700"
                                    >
                                      <CheckCircle size={16} />
                                    </button>
                                    <button onClick={async () => {
                                      try {
                                        await updateDoc(doc(db, 'registrations', approval.id), { status: 'Rejected' });
                                        logAction(`Rejected registration for ${approval.username}`);
                                      } catch (error) {
                                        handleFirestoreError(error, OperationType.UPDATE, `registrations/${approval.id}`);
                                      }
                                    }} className="text-rose-500 hover:text-rose-700">
                                      <Trash2 size={16} />
                                    </button>
                                  </>
                                )}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="lg:hidden space-y-4">
                      {approvals.filter(a => a.type === 'User Registration').map(approval => (
                        <div key={approval.id} className="p-4 border border-slate-100 rounded-xl space-y-3">
                          <div className="flex justify-between items-start">
                            <h4 className="font-bold text-slate-900">{approval.username}</h4>
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{approval.status}</span>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">ROLE</p>
                              <select 
                                value={approval.role || roles[0]?.name || 'User'} 
                                onChange={async (e) => {
                                  try {
                                    await updateDoc(doc(db, 'registrations', approval.id), { role: e.target.value });
                                  } catch (error) {
                                    handleFirestoreError(error, OperationType.UPDATE, `registrations/${approval.id}`);
                                  }
                                }}
                                className="w-full bg-slate-50 p-2 rounded-lg font-bold text-xs text-slate-800 outline-none"
                              >
                                {roles.map(role => (
                                  <option key={role.id} value={role.name}>{role.name}</option>
                                ))}
                              </select>
                            </div>
                            <div>
                              <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">PAGES</p>
                              <div className="relative">
                                <button 
                                  onClick={() => setOpenApprovalDropdownId(openApprovalDropdownId === approval.id ? null : approval.id)}
                                  className="w-full bg-slate-50 p-2 rounded-lg font-bold text-xs text-slate-800 flex items-center justify-between"
                                >
                                  {approval.pageAccess?.length || 0} Pages <ChevronDown size={10} />
                                </button>
                                {openApprovalDropdownId === approval.id && (
                                  <div className="absolute right-0 top-full mt-1 w-48 bg-white border border-slate-100 shadow-xl rounded-xl p-2 z-50">
                                    {['Dashboard', 'Inventory', 'Movement', 'Planning', 'Tools', 'Admin'].map(page => (
                                      <label key={page} className="flex items-center gap-2 p-1.5 hover:bg-slate-50 rounded-lg cursor-pointer text-[10px] font-bold text-slate-600">
                                        <input 
                                          type="checkbox" 
                                          checked={approval.pageAccess?.includes(page)}
                                          onChange={async (e) => {
                                            const newPages = e.target.checked 
                                              ? [...(approval.pageAccess || []), page]
                                              : (approval.pageAccess || []).filter((p: string) => p !== page);
                                            try {
                                              await updateDoc(doc(db, 'registrations', approval.id), { pageAccess: newPages });
                                            } catch (error) {
                                              handleFirestoreError(error, OperationType.UPDATE, `registrations/${approval.id}`);
                                            }
                                          }}
                                          className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                        />
                                        {page}
                                      </label>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                              {approval.status === 'Pending' && (
                                <div className="flex gap-2 pt-2">
                                  <button 
                                    onClick={async () => {
                                      try {
                                        await updateDoc(doc(db, 'registrations', approval.id), { status: 'Approved' });
                                        await addDoc(collection(db, 'staffs'), {
                                          uid: approval.id,
                                          name: approval.username,
                                          username: approval.username,
                                          password: approval.password,
                                          role: approval.role || roles[0]?.name || 'User',
                                          status: 'Active',
                                          pages: approval.pageAccess || ['Dashboard'],
                                          createdAt: Timestamp.now()
                                        });
                                        logAction(`Approved registration for ${approval.username}`);
                                      } catch (error) {
                                        handleFirestoreError(error, OperationType.WRITE, 'registrations/staffs');
                                      }
                                    }} 
                                    className="flex-1 bg-emerald-50 text-emerald-600 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-2"
                                  >
                                    <CheckCircle size={14} /> APPROVE
                                  </button>
                                  <button 
                                    onClick={async () => {
                                      try {
                                        await updateDoc(doc(db, 'registrations', approval.id), { status: 'Rejected' });
                                        logAction(`Rejected registration for ${approval.username}`);
                                      } catch (error) {
                                        handleFirestoreError(error, OperationType.UPDATE, `registrations/${approval.id}`);
                                      }
                                    }} 
                                    className="flex-1 bg-rose-50 text-rose-600 py-2 rounded-lg font-bold text-xs flex items-center justify-center gap-2"
                                  >
                                    <Trash2 size={14} /> REJECT
                                  </button>
                                </div>
                              )}
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white p-4 lg:p-8 rounded-2xl lg:rounded-3xl border border-slate-100 shadow-sm">
                    <div className="flex items-center justify-between mb-6">
                      <h3 className="text-lg font-black text-slate-800 uppercase">Editor Updates</h3>
                      <button 
                        onClick={async () => {
                          try {
                            const editorUpdates = approvals.filter(a => a.type === 'Editor Update' && a.status === 'Unread');
                            const updatePromises = editorUpdates.map(update => 
                              updateDoc(doc(db, 'registrations', update.id), { status: 'Read' })
                            );
                            await Promise.all(updatePromises);
                            toast.success('All updates marked as read');
                          } catch (error) {
                            handleFirestoreError(error, OperationType.UPDATE, 'registrations');
                          }
                        }}
                        className="text-[10px] font-bold text-blue-600 uppercase tracking-widest hover:underline"
                      >
                        Mark all as read
                      </button>
                    </div>
                    
                    <div className="space-y-4">
                      {approvals.filter(a => a.type === 'Editor Update').length === 0 ? (
                        <div className="text-center py-12 text-slate-400 font-bold uppercase tracking-widest text-xs">No editor updates found</div>
                      ) : (
                        approvals.filter(a => a.type === 'Editor Update').map(update => (
                          <div key={update.id} className={cn(
                            "p-4 rounded-2xl border transition-all",
                            update.status === 'Unread' ? "bg-blue-50/50 border-blue-100 shadow-sm" : "bg-white border-slate-100"
                          )}>
                            <div className="flex items-start justify-between gap-4">
                              <div className="flex items-start gap-3">
                                <div className={cn(
                                  "w-8 h-8 rounded-lg flex items-center justify-center shrink-0",
                                  update.status === 'Unread' ? "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-400"
                                )}>
                                  <History size={16} />
                                </div>
                                <div>
                                  <p className="text-xs font-bold text-slate-900">{update.details}</p>
                                  <p className="text-[10px] text-slate-400 mt-1 uppercase font-bold">{new Date(update.timestamp).toLocaleString()}</p>
                                </div>
                              </div>
                              {update.status === 'Unread' && (
                                <button 
                                  onClick={async () => {
                                    try {
                                      await updateDoc(doc(db, 'registrations', update.id), { status: 'Read' });
                                    } catch (error) {
                                      handleFirestoreError(error, OperationType.UPDATE, `registrations/${update.id}`);
                                    }
                                  }}
                                  className="p-1.5 text-blue-600 hover:bg-blue-100 rounded-lg transition-colors"
                                >
                                  <CheckCircle size={16} />
                                </button>
                              )}
                              <button 
                                onClick={async () => {
                                  try {
                                    await deleteDoc(doc(db, 'registrations', update.id));
                                  } catch (error) {
                                    handleFirestoreError(error, OperationType.DELETE, `registrations/${update.id}`);
                                  }
                                }}
                                className="p-1.5 text-slate-300 hover:text-rose-500 hover:bg-rose-50 rounded-lg transition-colors"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {adminTab === 'Audit Log' && (
                <div className="space-y-6">
                  <div className="bg-white p-4 lg:p-8 rounded-2xl lg:rounded-3xl border border-slate-100 shadow-sm">
                    <h3 className="text-lg font-black text-slate-800 uppercase mb-6">Audit Logs</h3>
                    
                    {/* Desktop Table */}
                    <div className="hidden lg:block overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="text-left text-slate-400 uppercase tracking-widest">
                            <th className="pb-4">Timestamp</th>
                            <th className="pb-4">User</th>
                            <th className="pb-4">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {auditLogs.map(log => (
                            <tr key={log.id} className="border-t border-slate-100">
                              <td className="py-4 text-slate-500">{log.timestamp?.toDate ? log.timestamp.toDate().toLocaleString() : log.timestamp}</td>
                              <td className="py-4 font-bold">{log.user}</td>
                              <td className="py-4">{log.action}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile Cards */}
                    <div className="lg:hidden space-y-4">
                      {auditLogs.map(log => (
                        <div key={log.id} className="p-4 border border-slate-100 rounded-xl space-y-2">
                          <div className="flex justify-between items-center">
                            <span className="text-[8px] font-black text-slate-400 uppercase tracking-widest">{log.timestamp?.toDate ? log.timestamp.toDate().toLocaleString() : log.timestamp}</span>
                            <span className="font-bold text-slate-900 text-xs">{log.user}</span>
                          </div>
                          <p className="text-xs text-slate-600">{log.action}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="bg-white p-4 lg:p-8 rounded-2xl lg:rounded-3xl border border-rose-100 shadow-sm">
                    <div className="flex items-center gap-3 mb-6">
                      <div className="p-2 bg-rose-50 text-rose-600 rounded-full">
                        <Trash2 size={20} />
                      </div>
                      <h3 className="text-lg font-black text-slate-800 uppercase">Data Management</h3>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                      <button 
                        onClick={() => handleClearCollection('stockInLogs', 'Stock In Logs')}
                        disabled={isClearing !== null}
                        className="flex items-center justify-center gap-2 bg-rose-50 text-rose-600 p-4 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-rose-100 transition-all border border-rose-100 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isClearing === 'stockInLogs' ? (
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
                            CLEARING...
                          </div>
                        ) : (
                          <><Trash2 size={16} /> CLEAR STOCK IN</>
                        )}
                      </button>

                      <button 
                        onClick={() => handleClearCollection('stockOutLogs', 'Stock Out Logs')}
                        disabled={isClearing !== null}
                        className="flex items-center justify-center gap-2 bg-rose-50 text-rose-600 p-4 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-rose-100 transition-all border border-rose-100 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isClearing === 'stockOutLogs' ? (
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
                            CLEARING...
                          </div>
                        ) : (
                          <><Trash2 size={16} /> CLEAR STOCK OUT</>
                        )}
                      </button>

                      <button 
                        onClick={() => handleClearCollection('pendingWorks', 'Pending Works')}
                        disabled={isClearing !== null}
                        className="flex items-center justify-center gap-2 bg-rose-50 text-rose-600 p-4 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-rose-100 transition-all border border-rose-100 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isClearing === 'pendingWorks' ? (
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 border-2 border-rose-600 border-t-transparent rounded-full animate-spin" />
                            CLEARING...
                          </div>
                        ) : (
                          <><Trash2 size={16} /> CLEAR PENDING WORKS</>
                        )}
                      </button>

                      <button 
                        onClick={() => handleClearCollection('auditLogs', 'Audit Logs')}
                        disabled={isClearing !== null}
                        className="flex items-center justify-center gap-2 bg-rose-600 text-white p-4 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-rose-700 transition-all shadow-lg shadow-rose-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {isClearing === 'auditLogs' ? (
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            CLEARING...
                          </div>
                        ) : (
                          <><Trash2 size={16} /> CLEAR AUDIT LOG</>
                        )}
                      </button>
                    </div>
                    <p className="mt-4 text-[10px] text-slate-400 font-bold uppercase tracking-widest text-center">
                      Warning: These actions will permanently delete all records from the database.
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'Job Card Generator' && (
            <motion.div
              key="job-card-generator"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="min-h-[calc(100vh-120px)] h-auto lg:h-[calc(100vh-120px)] flex flex-col lg:flex-row gap-6"
            >
              {/* Left Panel: Creator */}
              <div className="w-full lg:w-80 flex flex-col gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 lg:p-6 flex flex-col gap-6 h-full">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setActiveTab('Dashboard')}
                        className="p-1 hover:bg-slate-100 rounded transition-colors"
                      >
                        <ChevronRight className="rotate-180" size={16} />
                      </button>
                      <h3 className="text-[10px] lg:text-xs font-black text-slate-800 uppercase tracking-widest">CREATOR</h3>
                    </div>
                    <div className="flex bg-slate-100 p-1 rounded-lg">
                      <button 
                        onClick={() => setCardPrefix('EP')}
                        className={cn(
                          "px-3 py-1 text-[10px] font-black rounded-md transition-all",
                          cardPrefix === 'EP' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600"
                        )}
                      >
                        EP
                      </button>
                      <button 
                        onClick={() => setCardPrefix('FP')}
                        className={cn(
                          "px-3 py-1 text-[10px] font-black rounded-md transition-all",
                          cardPrefix === 'FP' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600"
                        )}
                      >
                        FP
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col gap-2 min-h-[200px] lg:min-h-0">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ORDER DETAILS</label>
                    <textarea 
                      placeholder="Paste WhatsApp order..."
                      value={whatsappOrder}
                      onChange={(e) => setWhatsappOrder(e.target.value)}
                      className="flex-1 w-full bg-slate-50 border border-slate-100 rounded-xl p-4 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all resize-none min-h-[150px] lg:min-h-0"
                    />
                  </div>

                  <div className="space-y-3">
                    <button 
                      onClick={handleAiGenerate}
                      disabled={isGenerating}
                      className="w-full flex items-center justify-center gap-2 bg-[#b0bec5] text-white py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-[#90a4ae] transition-all shadow-md disabled:opacity-50"
                    >
                      {isGenerating ? <Activity className="animate-spin" size={16} /> : <Wand2 size={16} />}
                      AI GENERATE
                    </button>
                    
                    <div className="relative flex items-center justify-center py-2">
                      <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-100"></div></div>
                      <span className="relative px-2 bg-white text-[8px] font-black text-slate-300 uppercase">OR</span>
                    </div>

                    <button 
                      onClick={handleManualBlankCard}
                      className="w-full flex items-center justify-center gap-2 bg-white border-2 border-slate-100 text-slate-800 py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all"
                    >
                      <FilePlus size={16} className="text-emerald-500" />
                      MANUAL BLANK CARD
                    </button>
                  </div>

                  <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 flex gap-3">
                    <Info size={16} className="text-blue-500 shrink-0 mt-0.5" />
                    <p className="text-[9px] font-bold text-blue-700 leading-relaxed">
                      Blank cards automatically use sequential serial numbers based on current Financial Year.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Panel: Preview */}
              <div className="flex-1 flex flex-col gap-6 min-h-[500px] lg:min-h-0">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 lg:p-6 flex flex-col h-full overflow-hidden relative">
                  {/* Floating Action Button for Instant PDF Download */}
                  {jobCards.length > 0 && (
                    <div className="absolute bottom-6 right-6 z-20 print:hidden">
                      <button
                        onClick={handleSaveToPdf}
                        disabled={isGenerating}
                        className="flex items-center gap-3 bg-blue-600 hover:bg-blue-700 text-white px-5 py-3.5 rounded-full shadow-2xl font-black text-xs uppercase tracking-wider transition-all transform hover:scale-105 active:scale-95 disabled:opacity-50"
                        title="Download Print-Ready PDF"
                      >
                        {isGenerating ? <Activity className="animate-spin" size={18} /> : <Download size={18} />}
                        <span>DOWNLOAD PDF</span>
                      </button>
                    </div>
                  )}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-xl">
                        <FileText size={20} />
                      </div>
                      <h3 className="text-[10px] lg:text-xs font-black text-slate-800 uppercase tracking-widest">PREVIEW</h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 lg:gap-3">
                      <button 
                        onClick={() => {
                          setConfirmModal({
                            isOpen: true,
                            title: 'Clear Job Cards',
                            message: 'Are you sure you want to clear all job cards? This action cannot be undone.',
                            onConfirm: async () => {
                              try {
                                const snapshot = await getDocs(collection(db, 'jobCards'));
                                const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
                                await Promise.all(deletePromises);
                                toast.success('All job cards cleared');
                              } catch (error) {
                                handleFirestoreError(error, OperationType.DELETE, 'jobCards');
                              }
                            }
                          });
                        }}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-rose-50 text-rose-600 px-3 lg:px-4 py-2 rounded-lg text-[9px] lg:text-[10px] font-black uppercase tracking-widest hover:bg-rose-100 transition-all"
                      >
                        <Trash size={14} /> CLEAR
                      </button>
                      <button 
                        onClick={() => window.print()}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-emerald-50 text-emerald-600 px-3 lg:px-4 py-2 rounded-lg text-[9px] lg:text-[10px] font-black uppercase tracking-widest hover:bg-emerald-100 transition-all"
                      >
                        <FileText size={14} /> PRINT
                      </button>
                      <button 
                        onClick={handleSaveToPdf}
                        disabled={isGenerating}
                        className="w-full sm:w-auto flex items-center justify-center gap-2 bg-blue-600 text-white px-4 lg:px-6 py-2 rounded-lg text-[9px] lg:text-[10px] font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-md disabled:opacity-50"
                      >
                        {isGenerating ? <Activity className="animate-spin" size={14} /> : <Save size={14} />}
                        {isGenerating ? 'SAVING...' : 'SAVE'}
                      </button>
                      <button 
                        onClick={() => {
                          const worksheet = XLSX.utils.json_to_sheet(jobCards.map(card => ({
                            'Job Card No': card.jobCardNo,
                            'Date': card.date,
                            'Work Name': card.workName,
                            'Size': card.size,
                            'GSM': card.gsm,
                            'Total Gross': card.totalGross,
                            'Delivery Location': card.deliveryLoc,
                            'Loading Date': card.loadingDate
                          })));
                          const workbook = XLSX.utils.book_new();
                          XLSX.utils.book_append_sheet(workbook, worksheet, "Job Cards");
                          XLSX.writeFile(workbook, `JobCards_${new Date().toISOString().split('T')[0]}.xlsx`);
                        }}
                        className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-amber-50 text-amber-600 px-3 lg:px-4 py-2 rounded-lg text-[9px] lg:text-[10px] font-black uppercase tracking-widest hover:bg-amber-100 transition-all"
                      >
                        <FileSpreadsheet size={14} /> EXCEL
                      </button>
                    </div>
                  </div>

                  <div 
                    id="job-cards-print-area"
                    className="flex-1 bg-slate-50 rounded-2xl border border-slate-100 overflow-y-auto p-4 lg:p-8 flex flex-wrap gap-4 lg:gap-8 justify-center print:bg-white print:p-0 print:overflow-visible print:grid print:grid-cols-2 print:gap-4 print:w-full"
                    style={{ backgroundColor: '#f8fafc' }}
                  >
                    {jobCards.length === 0 ? (
                      <div className="flex flex-col items-center justify-center min-h-[300px] lg:h-full text-slate-300 gap-4">
                        <FileText size={64} strokeWidth={1} />
                        <p className="text-[10px] font-black uppercase tracking-[0.2em]">NO CARDS GENERATED</p>
                      </div>
                    ) : (
                      jobCards.map((card, idx) => (
                        <div key={card.id} className="relative group print:break-inside-avoid w-full flex justify-center lg:w-auto">
                          <div className="absolute -top-2 -right-2 opacity-0 group-hover:opacity-100 transition-opacity z-10 print:hidden flex gap-2">
                            <button 
                              onClick={() => {
                                const printWindow = window.open('', '_blank');
                                if (printWindow) {
                                  printWindow.document.write(`
                                    <html>
                                      <head>
                                        <title>Job Card ${card.jobCardNo}</title>
                                        <style>
                                          body { font-family: Arial, sans-serif; padding: 20px; }
                                          .card { border: 2px solid black; width: 140mm; margin: 0 auto; }
                                          .row { display: grid; grid-template-columns: 160px 1fr; border-bottom: 2px solid black; }
                                          .row:last-child { border-bottom: none; }
                                          .label { padding: 12px; font-weight: bold; text-transform: uppercase; border-right: 2px solid black; }
                                          .value { padding: 12px; font-weight: bold; }
                                          .sign-area { min-height: 50px; }
                                          @media print {
                                            @page { size: A4 portrait; margin: 10mm; }
                                            body { padding: 0; margin: 0; }
                                            .card { width: 190mm; border: 2px solid black; margin: 0 auto; page-break-after: always; }
                                          }
                                        </style>
                                      </head>
                                      <body>
                                        <div class="card">
                                          <div class="row"><div class="label">JOB CARD NO:</div><div class="value">${card.jobCardNo}</div></div>
                                          <div class="row"><div class="label">DATE:</div><div class="value">${formatDate(card.date)}</div></div>
                                          <div class="row"><div class="label">WORK NAME:</div><div class="value">${card.workName}</div></div>
                                          <div class="row"><div class="label">SIZE:</div><div class="value">${card.size}</div></div>
                                          <div class="row"><div class="label">GSM:</div><div class="value">${card.gsm}</div></div>
                                          <div class="row"><div class="label">TOTAL GROSS:</div><div class="value">${card.totalGross}</div></div>
                                          <div class="row"><div class="label">DELIVERY LOCATION:</div><div class="value">${card.deliveryLoc}</div></div>
                                          <div class="row"><div class="label">LOADING DATE:</div><div class="value">${formatDate(card.loadingDate)}</div></div>
                                          <div class="row"><div class="label">SUPERVISOR SIGN:</div><div class="value sign-area"></div></div>
                                          <div class="row"><div class="label">ACCOUNTANT SIGN:</div><div class="value sign-area"></div></div>
                                        </div>
                                        <script>window.print(); window.close();</script>
                                      </body>
                                    </html>
                                  `);
                                  printWindow.document.close();
                                }
                              }}
                              className="p-1.5 bg-emerald-500 text-white rounded-full shadow-lg hover:bg-emerald-600 transition-colors"
                              title="Print this card"
                            >
                              <Printer size={12} />
                            </button>
                            <button 
                              onClick={async () => {
                                try {
                                  await deleteDoc(doc(db, 'jobCards', card.id));
                                  toast.success('Job card deleted');
                                } catch (error) {
                                  handleFirestoreError(error, OperationType.DELETE, `jobCards/${card.id}`);
                                }
                              }}
                              className="p-1.5 bg-rose-500 text-white rounded-full shadow-lg hover:bg-rose-600 transition-colors"
                            >
                              <Trash size={12} />
                            </button>
                          </div>
                          <div 
                            className="w-full max-w-[500px] bg-white border-2 border-black p-0 flex flex-col gap-0 shadow-xl print:shadow-none print:m-0 print:border-2 print:w-[140mm] print:max-w-[140mm]"
                            style={{ 
                              fontFamily: 'Arial, sans-serif', 
                              fontSize: '13pt', 
                              lineHeight: '1.4',
                              backgroundColor: '#ffffff',
                              borderColor: '#000000',
                              color: '#000000'
                            }}
                          >
                            <div className="grid grid-cols-[160px_1fr] border-b-2 border-black" style={{ borderColor: '#000000' }}>
                              <div className="p-3 font-bold uppercase border-r-2 border-black flex items-center" style={{ borderColor: '#000000' }}>JOB CARD NO:</div>
                              <div className="p-3 font-bold">{card.jobCardNo}</div>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] border-b-2 border-black" style={{ borderColor: '#000000' }}>
                              <div className="p-3 font-bold uppercase border-r-2 border-black flex items-center" style={{ borderColor: '#000000' }}>DATE:</div>
                              <div className="p-0 relative">
                                <input 
                                  type="date" 
                                  value={card.date} 
                                  onChange={async (e) => {
                                    try {
                                      await updateDoc(doc(db, 'jobCards', card.id), { date: e.target.value });
                                    } catch (error) {
                                      handleFirestoreError(error, OperationType.UPDATE, `jobCards/${card.id}`);
                                    }
                                  }}
                                  className="w-full border-none focus:ring-0 p-3 bg-transparent h-full font-bold print:hidden"
                                  style={{ fontSize: '13pt', color: '#000000' }}
                                />
                                <div className="hidden print:block p-3 font-bold">
                                  {formatDate(card.date)}
                                </div>
                              </div>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] border-b-2 border-black" style={{ borderColor: '#000000' }}>
                              <div className="p-3 font-bold uppercase border-r-2 border-black flex items-center" style={{ borderColor: '#000000' }}>WORK NAME</div>
                              <div className="p-0">
                                <input 
                                  type="text" 
                                  value={card.workName} 
                                  onChange={async (e) => {
                                    try {
                                      await updateDoc(doc(db, 'jobCards', card.id), { workName: e.target.value });
                                    } catch (error) {
                                      handleFirestoreError(error, OperationType.UPDATE, `jobCards/${card.id}`);
                                    }
                                  }}
                                  className="w-full border-none focus:ring-0 p-3 bg-transparent font-bold h-full"
                                  style={{ fontSize: '13pt', color: '#000000' }}
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] border-b-2 border-black" style={{ borderColor: '#000000' }}>
                              <div className="p-3 font-bold uppercase border-r-2 border-black flex items-center" style={{ borderColor: '#000000' }}>SIZE</div>
                              <div className="p-0">
                                <input 
                                  type="text" 
                                  value={card.size} 
                                  onChange={async (e) => {
                                    try {
                                      await updateDoc(doc(db, 'jobCards', card.id), { size: e.target.value });
                                    } catch (error) {
                                      handleFirestoreError(error, OperationType.UPDATE, `jobCards/${card.id}`);
                                    }
                                  }}
                                  className="w-full border-none focus:ring-0 p-3 bg-transparent h-full font-bold"
                                  style={{ fontSize: '13pt', color: '#000000' }}
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] border-b-2 border-black" style={{ borderColor: '#000000' }}>
                              <div className="p-3 font-bold uppercase border-r-2 border-black flex items-center" style={{ borderColor: '#000000' }}>GSM</div>
                              <div className="p-0">
                                <input 
                                  type="text" 
                                  value={card.gsm} 
                                  onChange={async (e) => {
                                    try {
                                      await updateDoc(doc(db, 'jobCards', card.id), { gsm: e.target.value });
                                    } catch (error) {
                                      handleFirestoreError(error, OperationType.UPDATE, `jobCards/${card.id}`);
                                    }
                                  }}
                                  className="w-full border-none focus:ring-0 p-3 bg-transparent h-full font-bold"
                                  style={{ fontSize: '13pt', color: '#000000' }}
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] border-b-2 border-black" style={{ borderColor: '#000000' }}>
                              <div className="p-3 font-bold uppercase border-r-2 border-black flex items-center" style={{ borderColor: '#000000' }}>TOTAL GROSS</div>
                              <div className="p-0">
                                <input 
                                  type="text" 
                                  value={card.totalGross} 
                                  onChange={async (e) => {
                                    try {
                                      await updateDoc(doc(db, 'jobCards', card.id), { totalGross: e.target.value });
                                    } catch (error) {
                                      handleFirestoreError(error, OperationType.UPDATE, `jobCards/${card.id}`);
                                    }
                                  }}
                                  className="w-full border-none focus:ring-0 p-3 bg-transparent h-full font-bold"
                                  style={{ fontSize: '13pt', color: '#000000' }}
                                />
                              </div>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] border-b-2 border-black" style={{ borderColor: '#000000' }}>
                              <div className="p-3 font-bold uppercase border-r-2 border-black flex items-center" style={{ borderColor: '#000000' }}>DELIVERY LOCATION</div>
                              <div className="p-0">
                                <select 
                                  value={card.deliveryLoc} 
                                  onChange={async (e) => {
                                    try {
                                      await updateDoc(doc(db, 'jobCards', card.id), { deliveryLoc: e.target.value });
                                    } catch (error) {
                                      handleFirestoreError(error, OperationType.UPDATE, `jobCards/${card.id}`);
                                    }
                                  }}
                                  className="w-full border-none focus:ring-0 p-3 bg-transparent h-full appearance-none font-bold"
                                  style={{ fontSize: '13pt', color: '#000000' }}
                                >
                                  <option value="">Select Location</option>
                                  <option value="AKP">AKP</option>
                                  <option value="KKP">KKP</option>
                                  <option value="FP">FP</option>
                                  <option value="EP">EP</option>
                                  <option value="OTHER">OTHER</option>
                                </select>
                              </div>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] border-b-2 border-black" style={{ borderColor: '#000000' }}>
                              <div className="p-3 font-bold uppercase border-r-2 border-black flex items-center" style={{ borderColor: '#000000' }}>LOADING DATE</div>
                              <div className="p-0 relative">
                                <input 
                                  type="date" 
                                  value={card.loadingDate} 
                                  onChange={(e) => {
                                    const newCards = [...jobCards];
                                    newCards[idx].loadingDate = e.target.value;
                                    setJobCards(newCards);
                                  }}
                                  className="w-full border-none focus:ring-0 p-3 bg-transparent h-full font-bold print:hidden"
                                  style={{ fontSize: '13pt', color: '#000000' }}
                                />
                                <div className="hidden print:block p-3 font-bold">
                                  {formatDate(card.loadingDate)}
                                </div>
                              </div>
                            </div>
                            <div className="grid grid-cols-[160px_1fr] border-b-2 border-black" style={{ borderColor: '#000000' }}>
                              <div className="p-3 font-bold uppercase border-r-2 border-black flex items-center" style={{ borderColor: '#000000' }}>SUPERVISOR SIGN</div>
                              <div className="p-3 min-h-[50px]"></div>
                            </div>
                            <div className="grid grid-cols-[160px_1fr]" style={{ borderColor: '#000000' }}>
                              <div className="p-3 font-bold uppercase border-r-2 border-black flex items-center" style={{ borderColor: '#000000' }}>ACCOUNTANT SIGN</div>
                              <div className="p-3 min-h-[50px]"></div>
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {activeTab === 'Work Order Creator' && (
            <motion.div
              key="work-order-creator"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="min-h-[calc(100vh-120px)] h-auto lg:h-[calc(100vh-120px)] flex flex-col lg:flex-row gap-6"
            >
              {/* Left Panel: WhatsApp Input & Actions */}
              <div className="w-full lg:w-96 flex flex-col gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-4 lg:p-6 flex flex-col gap-6 h-full">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <button 
                        onClick={() => setActiveTab('Full Inventory')}
                        className="p-1 hover:bg-slate-100 rounded transition-colors"
                      >
                        <ChevronRight className="rotate-180" size={16} />
                      </button>
                      <h3 className="text-[10px] lg:text-xs font-black text-slate-800 uppercase tracking-widest">WORK ORDER CREATOR</h3>
                    </div>
                    <div className="flex bg-slate-100 p-1 rounded-lg">
                      <button 
                        onClick={() => setWorkOrderPrefix('EP')}
                        className={cn(
                          "px-3 py-1 text-[10px] font-black rounded-md transition-all",
                          workOrderPrefix === 'EP' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600"
                        )}
                      >
                        EP
                      </button>
                      <button 
                        onClick={() => setWorkOrderPrefix('FP')}
                        className={cn(
                          "px-3 py-1 text-[10px] font-black rounded-md transition-all",
                          workOrderPrefix === 'FP' ? "bg-white text-slate-900 shadow-sm" : "text-slate-400 hover:text-slate-600"
                        )}
                      >
                        FP
                      </button>
                    </div>
                  </div>

                  <div className="flex-1 flex flex-col gap-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">PASTE WHATSAPP ORDER</label>
                    <textarea 
                      placeholder="Paste WhatsApp work-order message here...&#10;Item : FW10004 Fera green&#10;Size : 54*86&#10;Gsm : 280&#10;Quantity : 35 gross ( ener )"
                      value={workOrderInputText}
                      onChange={(e) => setWorkOrderInputText(e.target.value)}
                      className="flex-1 w-full bg-slate-50 border border-slate-100 rounded-xl p-4 text-xs focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500 transition-all resize-none min-h-[180px]"
                    />
                  </div>

                  <div className="space-y-3">
                    <button 
                      onClick={handleCheckStockWorkOrder}
                      className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white py-3 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-blue-700 transition-all shadow-md cursor-pointer"
                    >
                      <CheckCircle size={16} />
                      CHECK STOCK & VERIFY
                    </button>

                    <button 
                      onClick={() => {
                        setWorkOrderInputText('');
                        setWorkOrderReview(null);
                        toast.success('Draft cleared');
                      }}
                      className="w-full flex items-center justify-center gap-2 bg-white border border-slate-200 text-slate-600 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 transition-all cursor-pointer"
                    >
                      <Trash2 size={14} className="text-rose-500" />
                      CLEAR DRAFT
                    </button>
                  </div>
                </div>
              </div>

              {/* Right Panel: Review & Stock Verification */}
              <div className="flex-1 flex flex-col gap-6">
                <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col h-full justify-between">
                  <div className="space-y-6">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 bg-blue-50 text-blue-600 rounded-xl">
                          <ClipboardList size={22} />
                        </div>
                        <div>
                          <h3 className="text-sm font-black text-slate-900 uppercase tracking-wide">STOCK AVAILABILITY & VARIANCE REVIEW</h3>
                          <p className="text-[11px] text-slate-400 font-medium">Verify live inventory and negative stock variance before processing</p>
                        </div>
                      </div>
                      {workOrderReview && (
                        <span className={cn(
                          "px-3 py-1 rounded-full text-[10px] font-black uppercase",
                          workOrderReview.status === 'Matched' ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                        )}>
                          {workOrderReview.status === 'Matched' ? 'EXACT MATCH FOUND' : 'EXACT STOCK NOT FOUND'}
                        </span>
                      )}
                    </div>

                    {!workOrderReview ? (
                      <div className="flex flex-col items-center justify-center py-24 text-slate-300 gap-4">
                        <ClipboardList size={56} strokeWidth={1} />
                        <p className="text-xs font-black uppercase tracking-[0.2em] text-slate-400">Paste an order and click Check Stock</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        <div className="bg-white border-2 border-slate-900 w-full lg:w-[500px] mx-auto">
                          <div className="grid grid-cols-[160px_1fr] border-b-2 border-slate-900">
                            <div className="p-3 font-black text-xs uppercase border-r-2 border-slate-900">JOB CARD NO:</div>
                            <div className="p-3 font-bold text-xs">PENDING GENERATION</div>
                          </div>
                          <div className="grid grid-cols-[160px_1fr] border-b-2 border-slate-900">
                            <div className="p-3 font-black text-xs uppercase border-r-2 border-slate-900">DATE:</div>
                            <div className="p-3 font-bold text-xs">{new Date().toISOString().split('T')[0]}</div>
                          </div>
                          <div className="grid grid-cols-[160px_1fr] border-b-2 border-slate-900">
                            <div className="p-3 font-black text-xs uppercase border-r-2 border-slate-900">WORK NAME</div>
                            <div className="p-3 font-bold text-xs">{workOrderReview.workName}</div>
                          </div>
                          <div className="grid grid-cols-[160px_1fr] border-b-2 border-slate-900">
                            <div className="p-3 font-black text-xs uppercase border-r-2 border-slate-900">SIZE</div>
                            <div className="p-3 font-bold text-xs">{workOrderReview.size.replace('*', ' * ')}</div>
                          </div>
                          <div className="grid grid-cols-[160px_1fr] border-b-2 border-slate-900">
                            <div className="p-3 font-black text-xs uppercase border-r-2 border-slate-900">GSM</div>
                            <div className="p-3 font-bold text-xs">{workOrderReview.gsm}</div>
                          </div>
                          <div className="grid grid-cols-[160px_1fr] border-b-2 border-slate-900">
                            <div className="p-3 font-black text-xs uppercase border-r-2 border-slate-900">TOTAL GROSS</div>
                            <div className="p-3 font-bold text-xs">{workOrderReview.totalGross}</div>
                          </div>
                          <div className="grid grid-cols-[160px_1fr] border-b-2 border-slate-900">
                            <div className="p-3 font-black text-xs uppercase border-r-2 border-slate-900">DELIVERY LOCATION</div>
                            <div className="p-3 font-bold text-xs">PENDING</div>
                          </div>
                          <div className="grid grid-cols-[160px_1fr] border-b-2 border-slate-900">
                            <div className="p-3 font-black text-xs uppercase border-r-2 border-slate-900">LOADING DATE:</div>
                            <div className="p-3 font-bold text-xs">PENDING</div>
                          </div>
                          <div className="grid grid-cols-[160px_1fr] border-b-2 border-slate-900">
                            <div className="p-3 font-black text-xs uppercase border-r-2 border-slate-900">SUPERVISOR SIGN</div>
                            <div className="p-3 min-h-[40px]"></div>
                          </div>
                          <div className="grid grid-cols-[160px_1fr]">
                            <div className="p-3 font-black text-xs uppercase border-r-2 border-slate-900">ACCOUNTANT SIGN</div>
                            <div className="p-3 min-h-[40px]"></div>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                          <div className="bg-blue-50/70 p-5 rounded-2xl border border-blue-100 space-y-1">
                            <span className="text-[10px] font-black text-blue-600 uppercase tracking-widest">AVAILABLE STOCK</span>
                            <p className="text-2xl font-black text-blue-900">
                              {workOrderReview.size.includes('*') 
                                ? Math.round(workOrderReview.availableStock)
                                : workOrderReview.availableStock.toLocaleString()} 
                              <span className="text-xs font-bold text-blue-500"> {workOrderReview.size.includes('*') ? 'gross' : 'kg'}</span>
                            </p>
                          </div>
                          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-1">
                            <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">PROJECTED BALANCE</span>
                            <p className={cn(
                              "text-2xl font-black",
                              workOrderReview.projectedBalance < 0 ? "text-rose-600" : "text-emerald-700"
                            )}>
                              {workOrderReview.size.includes('*')
                                ? Math.round(workOrderReview.projectedBalance)
                                : workOrderReview.projectedBalance.toLocaleString()} 
                              <span className="text-xs font-bold"> {workOrderReview.size.includes('*') ? 'gross' : 'kg'}</span>
                            </p>
                          </div>
                          <div className={cn(
                            "p-5 rounded-2xl border space-y-1",
                            workOrderReview.negativeVariance > 0 ? "bg-rose-50 border-rose-200" : "bg-emerald-50 border-emerald-200"
                          )}>
                            <span className={cn(
                              "text-[10px] font-black uppercase tracking-widest",
                              workOrderReview.negativeVariance > 0 ? "text-rose-600" : "text-emerald-600"
                            )}>
                              {workOrderReview.negativeVariance > 0 ? 'NEGATIVE VARIANCE / SHORTAGE' : 'VARIANCE STATUS'}
                            </span>
                            <p className={cn(
                              "text-2xl font-black",
                              workOrderReview.negativeVariance > 0 ? "text-rose-700" : "text-emerald-700"
                            )}>
                              {workOrderReview.size.includes('*')
                                ? Math.round(workOrderReview.negativeVariance)
                                : workOrderReview.negativeVariance.toLocaleString()} 
                              <span className="text-xs font-bold"> {workOrderReview.size.includes('*') ? 'gross' : 'kg'}</span>
                            </p>
                          </div>
                        </div>

                        {workOrderReview.negativeVariance > 0 && (
                          <div className="p-4 bg-rose-50 border border-rose-200 rounded-2xl flex items-center gap-3 text-rose-800">
                            <AlertTriangle size={20} className="text-rose-600 shrink-0" />
                            <p className="text-xs font-bold">
                              Stock shortage detected! Proceeding will record a negative stock variance of {Math.round(workOrderReview.negativeVariance)} {workOrderReview.size.includes('*') ? 'gross' : 'kg'} in Pending Works and inventory logs.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {workOrderReview && workOrderReview.status === 'Matched' && (
                    <div className="pt-6 border-t border-slate-100 flex justify-end gap-3">
                      <button
                        onClick={() => {
                          const now = new Date();
                          const dateStr = now.toISOString().split('T')[0];
                          const monthStr = now.toLocaleString('default', { month: 'long' });
                          const cutSheets = String(Math.round(workOrderReview.requiredSheets || (workOrderReview.requiredQty * 144)));

                          let extractedItemCode = (workOrderReview.itemCode || workOrderReview.matchedItem?.itemCode || '').toUpperCase().trim();
                          let cleanWorkName = (workOrderReview.workName || '').trim();

                          // Extract item code if workName starts with an item code (e.g. "FW10013 cubix kids 1*4")
                          const codeMatch = cleanWorkName.match(/^([A-Za-z]{1,5}[-_]?\d{3,6}[A-Za-z0-9\-_]*)\s*(?:[-:]\s*)?(.*)$/i);
                          if (codeMatch) {
                            if (!extractedItemCode) {
                              extractedItemCode = codeMatch[1].toUpperCase();
                            }
                            if (codeMatch[2] && codeMatch[2].trim()) {
                              cleanWorkName = codeMatch[2].trim();
                            }
                          }

                          // Capitalize words nicely as per attached snap ("Cubix Kids 1*4")
                          cleanWorkName = cleanWorkName.replace(/\b[a-z]/g, c => c.toUpperCase());

                          // Determine company
                          let companyVal = workOrderReview.company || '';
                          if (!companyVal) {
                            const companyMatch = workOrderInputText.match(/(?:company|party|customer|client)[:\-]?\s*([A-Za-z0-9\s&.-]+)/i);
                            if (companyMatch) {
                              companyVal = companyMatch[1].trim().toUpperCase();
                            } else if (extractedItemCode) {
                              const lastLog = stockOutLogs.find(log => log.itemCode === extractedItemCode && log.company) || pendingWorks.find(w => w.itemCode === extractedItemCode && w.company);
                              if (lastLog && lastLog.company) {
                                companyVal = lastLog.company.toUpperCase();
                              }
                            }
                          }

                          setStockOutItem({
                            item: workOrderReview.matchedItem ? {
                              ...workOrderReview.matchedItem,
                              size: workOrderReview.matchedItem.size || workOrderReview.size,
                              gsm: workOrderReview.matchedItem.gsm || workOrderReview.gsm,
                              itemCode: extractedItemCode || workOrderReview.matchedItem.itemCode || '',
                              stock: workOrderReview.availableStock
                            } : {
                              size: workOrderReview.size,
                              gsm: workOrderReview.gsm,
                              itemCode: extractedItemCode,
                              stock: workOrderReview.availableStock
                            },
                            sectionTitle: workOrderReview.sectionTitle,
                            subTitle: workOrderReview.subTitle,
                            formData: {
                              date: dateStr,
                              month: monthStr,
                              company: companyVal,
                              quantity: workOrderReview.requiredQty.toString(),
                              itemCode: extractedItemCode,
                              workName: cleanWorkName,
                              cuttingSize: workOrderReview.size, // Perfectly placed cutting size
                              sheets: cutSheets, // Valid calculated sheet quantity
                              unit: workOrderReview.isDouble ? 'GROSS' : 'KG',
                              status: 'Cutting',
                              priority: 'Medium',
                              remarks: ''
                            },
                            isWorkOrder: true // Flag to identify this flow
                          });
                        }}
                        className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest shadow-xl transition-all cursor-pointer flex items-center gap-2"
                        title="1. Update Main Inventory, 2. Generate Job Card"
                      >
                        <CheckCircle size={16} /> PROCEED & PROCESS STOCK OPERATION
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* Work Order Success Modal */}
          <AnimatePresence>
            {showWorkOrderSuccessModal && successWorkOrderDetails && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
              >
                <motion.div 
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.95, opacity: 0 }}
                  className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden p-6 text-center space-y-6 border border-slate-100"
                >
                  <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-inner">
                    <CheckCircle size={36} />
                  </div>
                  <div className="space-y-3">
                    <h3 className="text-xl font-black text-slate-900 uppercase tracking-tight">Stock Out Completed Successfully</h3>
                    <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-left space-y-1.5 text-xs text-emerald-800 font-bold">
                      <p className="flex items-center gap-2">
                        <Check size={14} className="text-emerald-600 shrink-0" /> Inventory updated
                      </p>
                      <p className="flex items-center gap-2">
                        <Check size={14} className="text-emerald-600 shrink-0" /> Work added to Pending Works
                      </p>
                      <p className="flex items-center gap-2">
                        <Check size={14} className="text-emerald-600 shrink-0" /> Stock transaction recorded
                      </p>
                    </div>
                  </div>
                  <div className="bg-slate-50 p-4 rounded-2xl text-left space-y-1 text-xs font-bold text-slate-700 border border-slate-100">
                    <p><strong>Work Name:</strong> {successWorkOrderDetails.workName}</p>
                    <p><strong>Size / GSM:</strong> {successWorkOrderDetails.size} • {successWorkOrderDetails.gsm} GSM</p>
                    <p><strong>Quantity:</strong> {successWorkOrderDetails.totalGross}</p>
                  </div>
                  <div className="flex flex-col sm:flex-row gap-3 pt-2">
                    <button 
                      onClick={() => {
                        setShowWorkOrderSuccessModal(false);
                        setSuccessWorkOrderDetails(null);
                        setActiveTab('Pending Works');
                      }}
                      className="flex-1 p-3.5 rounded-xl border border-slate-200 text-slate-700 font-black text-xs uppercase tracking-wider hover:bg-slate-50 transition-all cursor-pointer text-center"
                    >
                      Return to Pending Works
                    </button>
                    <button 
                      onClick={async () => {
                        const newCard = {
                          workName: successWorkOrderDetails.workName,
                          size: successWorkOrderDetails.size,
                          gsm: successWorkOrderDetails.gsm,
                          totalGross: successWorkOrderDetails.totalGross,
                          deliveryLoc: '',
                          jobCardNo: generateJobCardNo(workOrderPrefix, jobCards.length),
                          date: new Date().toISOString().split('T')[0],
                          loadingDate: '',
                          timestamp: Timestamp.now()
                        };
                        try {
                          await addDoc(collection(db, 'jobCards'), newCard);
                          toast.success('Job Card generated successfully!');
                          setShowWorkOrderSuccessModal(false);
                          setSuccessWorkOrderDetails(null);
                          setActiveTab('Job Card Generator');
                        } catch (err: any) {
                          toast.error('Failed to generate Job Card');
                        }
                      }}
                      className="flex-1 p-3.5 rounded-xl bg-blue-600 text-white font-black text-xs uppercase tracking-wider hover:bg-blue-700 transition-all shadow-lg cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      <FileText size={16} /> Generate Job Card
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </AnimatePresence>

        {/* Global Stock Out Modal */}
        <AnimatePresence>
          {stockOutItem && (
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[105] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-[2rem] shadow-2xl w-full max-w-2xl overflow-hidden"
              >
                <div className="px-8 py-5 bg-[#dc2626] flex items-center justify-between">
                  <h3 className="text-xl font-bold text-white tracking-tight">
                    STOCK OUT - {stockOutItem.item?.size || stockOutItem.formData?.cuttingSize || ''} {stockOutItem.item?.gsm ? `(${String(stockOutItem.item.gsm).replace(/GSM/i, '').trim()})` : ''}
                  </h3>
                  <button onClick={() => setStockOutItem(null)} className="text-white/80 hover:text-white transition-colors cursor-pointer">
                    <X size={24} />
                  </button>
                </div>
                
                <div className="p-4 lg:p-8 space-y-4 lg:space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-5">
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-600">Date</label>
                      <div className="relative">
                        <input 
                          type="date" 
                          value={stockOutItem.formData.date || ''}
                          onChange={(e) => {
                            const date = new Date(e.target.value);
                            setStockOutItem({
                              ...stockOutItem,
                              formData: {
                                ...stockOutItem.formData,
                                date: e.target.value,
                                month: date.toLocaleString('default', { month: 'long' })
                              }
                            });
                          }}
                          className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all pr-12"
                        />
                        <Calendar className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                      </div>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-600">Month</label>
                      <input 
                        type="text" 
                        value={stockOutItem.formData.month || ''}
                        readOnly
                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-500 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-5">
                    <div className="space-y-1.5 relative">
                      <label className="text-sm font-semibold text-slate-600">Company (CAPS)</label>
                      <input 
                        type="text" 
                        placeholder="SREEPATHI"
                        value={stockOutItem.formData.company || ''}
                        onFocus={() => setShowCompanySuggestions(true)}
                        onChange={(e) => {
                          const val = e.target.value.toUpperCase();
                          setStockOutItem({
                            ...stockOutItem,
                            formData: { ...stockOutItem.formData, company: val }
                          });
                          setShowCompanySuggestions(true);
                        }}
                        className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                      />
                      {showCompanySuggestions && (
                        <div className="absolute z-50 left-0 right-0 mt-1 bg-white border border-slate-200 rounded-2xl shadow-xl max-h-48 overflow-y-auto">
                          {(() => {
                            const set = new Set<string>();
                            stockOutLogs.forEach(l => { if (l.company) set.add(l.company.toUpperCase()); });
                            pendingWorks.forEach(w => { if (w.company) set.add(w.company.toUpperCase()); });
                            const suggestions: string[] = Array.from(set).sort();
                            const queryText = (stockOutItem.formData.company || '').toUpperCase();
                            const filtered = suggestions.filter(c => c.includes(queryText) || c.startsWith(queryText));
                            if (filtered.length === 0) {
                              return <div className="px-4 py-2 text-xs text-slate-400 italic">Type to save/add new company</div>;
                            }
                            return filtered.map((comp: string, idx: number) => (
                              <div
                                key={idx}
                                onClick={() => {
                                  setStockOutItem({
                                    ...stockOutItem,
                                    formData: { ...stockOutItem.formData, company: comp }
                                  });
                                  setShowCompanySuggestions(false);
                                }}
                                className="px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer border-b border-slate-50 last:border-0"
                              >
                                {comp}
                              </div>
                            ));
                          })()}
                        </div>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-600">Quantity (Out)</label>
                      <input 
                        type="number" 
                        step="any"
                        value={stockOutItem.formData.quantity || ''}
                        onChange={(e) => setStockOutItem({
                          ...stockOutItem,
                          formData: { ...stockOutItem.formData, quantity: e.target.value }
                        })}
                        className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:gap-5">
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-600">Item Code (CAPS)</label>
                      <input 
                        type="text" 
                        placeholder="ENTER CODE TO AUTO-FILL"
                        value={stockOutItem.formData.itemCode || ''}
                        onChange={(e) => {
                          const newCode = e.target.value.toUpperCase();
                          const lastLog = stockOutLogs.find(log => log.itemCode === newCode) || pendingWorks.find(w => w.itemCode === newCode);
                          if (lastLog) {
                            const autoStatus = (lastLog.status && lastLog.status.toUpperCase() !== 'DELIVERED') 
                              ? lastLog.status 
                              : (stockOutItem.formData.status || 'Cutting');
                            setStockOutItem({
                              ...stockOutItem,
                              formData: {
                                ...stockOutItem.formData,
                                itemCode: newCode,
                                company: lastLog.company || stockOutItem.formData.company,
                                workName: lastLog.workName || stockOutItem.formData.workName,
                                unit: lastLog.unit || stockOutItem.formData.unit,
                                cuttingSize: lastLog.cutSize || stockOutItem.formData.cuttingSize,
                                status: autoStatus,
                                priority: lastLog.priority || stockOutItem.formData.priority,
                                remarks: lastLog.remarks || stockOutItem.formData.remarks
                              }
                            });
                          } else {
                            setStockOutItem({
                              ...stockOutItem,
                              formData: { ...stockOutItem.formData, itemCode: newCode }
                            });
                          }
                        }}
                        className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-600">Work Name</label>
                      <input 
                        type="text" 
                        value={stockOutItem.formData.workName || ''}
                        onChange={(e) => setStockOutItem({
                          ...stockOutItem,
                          formData: { ...stockOutItem.formData, workName: e.target.value }
                        })}
                        className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 lg:gap-5">
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-600">Unit</label>
                      <select 
                        value={stockOutItem.formData.unit || ''}
                        onChange={(e) => setStockOutItem({
                          ...stockOutItem,
                          formData: { ...stockOutItem.formData, unit: e.target.value }
                        })}
                        className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all font-bold"
                      >
                        <option value="GROSS">GROSS</option>
                        <option value="KG">KG</option>
                        <option value="NET">NET</option>
                        <option value="Cutting">Cutting</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-600">Cutting Size</label>
                      <input 
                        type="text" 
                        value={stockOutItem.formData.cuttingSize || ''}
                        onChange={(e) => setStockOutItem({
                          ...stockOutItem,
                          formData: { ...stockOutItem.formData, cuttingSize: e.target.value }
                        })}
                        className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-600 flex items-center gap-1.5">
                        <FileSpreadsheet size={14} className="text-blue-500" /> Sheets (Manual)
                      </label>
                      <input 
                        type="text" 
                        placeholder="Enter sheets..."
                        value={stockOutItem.formData.sheets || ''}
                        onChange={(e) => setStockOutItem({
                          ...stockOutItem,
                          formData: { ...stockOutItem.formData, sheets: e.target.value }
                        })}
                        className="w-full bg-blue-50/50 border border-blue-100 rounded-2xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition-all"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-600">Status</label>
                      <select 
                        value={stockOutItem.formData.status || ''}
                        onChange={(e) => setStockOutItem({
                          ...stockOutItem,
                          formData: { ...stockOutItem.formData, status: e.target.value }
                        })}
                        className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                      >
                        <option value="Cutting">Cutting</option>
                        <option value="Printing">Printing</option>
                        <option value="Packing">Packing</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-sm font-semibold text-slate-600">Priority</label>
                      <select 
                        value={stockOutItem.formData.priority || ''}
                        onChange={(e) => setStockOutItem({
                          ...stockOutItem,
                          formData: { ...stockOutItem.formData, priority: e.target.value }
                        })}
                        className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all"
                      >
                        <option value="Low">Low</option>
                        <option value="Medium">Medium</option>
                        <option value="High">High</option>
                        <option value="Urgent">Urgent</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-sm font-semibold text-slate-600">Remarks</label>
                    <textarea 
                      rows={2}
                      value={stockOutItem.formData.remarks || ''}
                      onChange={(e) => setStockOutItem({
                        ...stockOutItem,
                        formData: { ...stockOutItem.formData, remarks: e.target.value }
                      })}
                      className="w-full bg-white border border-slate-200 rounded-2xl px-4 py-2.5 text-slate-700 focus:outline-none focus:ring-2 focus:ring-rose-500/20 focus:border-rose-500 transition-all resize-none"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                    <button 
                      type="button"
                      onClick={() => setStockOutItem(null)}
                      className="px-6 py-3 text-sm font-bold text-slate-500 hover:text-slate-800 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    {stockOutItem.isWorkOrder && (
                      <button 
                        type="button"
                        onClick={async () => {
                          const newCard = {
                            workName: stockOutItem.formData.workName || stockOutItem.item?.workName || '',
                            size: stockOutItem.formData.cuttingSize || stockOutItem.item?.size || '',
                            gsm: String(stockOutItem.item?.gsm || '').replace(/GSM/i, '').trim(),
                            totalGross: stockOutItem.formData.quantity + ' ' + (stockOutItem.formData.unit || 'GROSS'),
                            deliveryLoc: '',
                            jobCardNo: generateJobCardNo(workOrderPrefix, jobCards.length),
                            date: stockOutItem.formData.date || new Date().toISOString().split('T')[0],
                            loadingDate: '',
                            timestamp: Timestamp.now()
                          };
                          try {
                            await addDoc(collection(db, 'jobCards'), newCard);
                            toast.info('Job Card generated without stock deduction (unprocessed stock).');
                            setStockOutItem(null);
                            setActiveTab('Job Card Generator');
                          } catch (err: any) {
                            toast.error('Failed to generate Job Card');
                          }
                        }}
                        className="flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-bold border border-slate-200 text-slate-700 hover:bg-slate-50 transition-all cursor-pointer"
                        title="Generate Job Card directly without deducting inventory"
                      >
                        <FileText size={18} className="text-slate-500" />
                        Generate Job Card
                      </button>
                    )}
                    <button 
                      type="button"
                      disabled={isProcessingStockOut}
                      onClick={handleConfirmStockOut}
                      className="flex items-center gap-2 bg-[#dc2626] text-white px-8 py-3.5 rounded-2xl text-sm font-bold hover:bg-rose-700 transition-all shadow-lg shadow-rose-500/20 cursor-pointer disabled:opacity-50"
                    >
                      {isProcessingStockOut ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Processing...
                        </>
                      ) : (
                        <>
                          <CheckCircle size={18} />
                          Proceed
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Global Negative Stock Warning Modal */}
        <AnimatePresence>
          {negativeStockWarning && (
            <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[115] flex items-center justify-center p-4">
              <motion.div 
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="bg-white rounded-3xl shadow-2xl w-full max-w-sm overflow-hidden"
              >
                <div className="p-8 text-center space-y-6">
                  <div className="w-20 h-20 bg-amber-50 rounded-full flex items-center justify-center mx-auto">
                    <AlertTriangle size={40} className="text-amber-500" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-xl font-bold text-slate-900">Negative Stock Warning</h3>
                    <p className="text-slate-500 text-sm leading-relaxed">
                      This action will result in negative stock. Are you sure you want to proceed?
                    </p>
                  </div>
                  <div className="flex flex-col gap-3 pt-2">
                    <button 
                      onClick={async () => {
                        await updateStock(negativeStockWarning.sectionTitle, negativeStockWarning.subTitle, negativeStockWarning.size, negativeStockWarning.gsm, negativeStockWarning.delta, true, undefined, negativeStockWarning.itemId);
                        await negativeStockWarning.onConfirm();
                        setNegativeStockWarning(null);
                      }}
                      className="w-full bg-amber-500 text-white py-4 rounded-2xl font-bold hover:bg-amber-600 transition-all shadow-lg shadow-amber-500/20 cursor-pointer"
                    >
                      Yes, Proceed
                    </button>
                    <button 
                      onClick={() => setNegativeStockWarning(null)}
                      className="w-full bg-slate-100 text-slate-600 py-4 rounded-2xl font-bold hover:bg-slate-200 transition-all cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Export Modal */}
        <AnimatePresence>
          {showExportModal && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
            >
              <motion.div 
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
              >
                <div className="bg-slate-900 p-6 text-white flex items-center justify-between">
                  <div>
                    <h3 className="text-xl font-bold">
                      Export {
                        exportSource === 'inventory' ? 'Inventory' : 
                        exportSource === 'stockIn' ? 'Stock In Logs' : 
                        exportSource === 'stockOut' ? 'Stock Out Logs' : 
                        exportSource === 'pendingWorks' ? 'Pending Works' :
                        exportSource === 'demandForecast' ? 'Demand Forecast' :
                        'Reorder Alerts'
                      }
                    </h3>
                    <p className="text-slate-400 text-sm mt-1">Select export parameters</p>
                  </div>
                  <div className="p-2 bg-white/10 rounded-lg">
                    {exportType === 'xlsx' ? <FileSpreadsheet className="w-6 h-6" /> : <FileText className="w-6 h-6" />}
                  </div>
                </div>
                
                <div className="p-6 space-y-6">
                  <div className="space-y-3">
                    <label className="text-sm font-semibold text-slate-700 uppercase tracking-wider">Export Period</label>
                    <div className="grid grid-cols-2 gap-3">
                      <button 
                        onClick={() => setExportPeriod('current')}
                        className={cn(
                          "p-3 rounded-xl border-2 transition-all text-sm font-medium",
                          exportPeriod === 'current' 
                            ? "border-slate-900 bg-slate-900 text-white" 
                            : "border-slate-100 bg-slate-50 text-slate-600 hover:border-slate-200"
                        )}
                      >
                        {exportSource === 'inventory' ? 'Current Stock' : 
                         exportSource === 'demandForecast' || exportSource === 'reorderAlerts' ? 'Current View' : 'Current Date'}
                      </button>
                      <button 
                        onClick={() => setExportPeriod('period')}
                        className={cn(
                          "p-3 rounded-xl border-2 transition-all text-sm font-medium",
                          exportPeriod === 'period' 
                            ? "border-slate-900 bg-slate-900 text-white" 
                            : "border-slate-100 bg-slate-50 text-slate-600 hover:border-slate-200"
                        )}
                      >
                        Historical Report
                      </button>
                    </div>
                  </div>

                  {exportPeriod === 'period' && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      className="space-y-4 pt-2"
                    >
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500 uppercase">Start Date</label>
                          <input 
                            type="date" 
                            value={exportStartDate}
                            onChange={(e) => setExportStartDate(e.target.value)}
                            className="w-full p-3 rounded-xl border-2 border-slate-100 focus:border-slate-900 focus:ring-0 transition-all text-sm"
                          />
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold text-slate-500 uppercase">End Date</label>
                          <input 
                            type="date" 
                            value={exportEndDate}
                            onChange={(e) => setExportEndDate(e.target.value)}
                            className="w-full p-3 rounded-xl border-2 border-slate-100 focus:border-slate-900 focus:ring-0 transition-all text-sm"
                          />
                        </div>
                      </div>
                      <div className="p-3 bg-amber-50 border border-amber-100 rounded-xl flex gap-3">
                        <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                        <p className="text-xs text-amber-800 leading-relaxed">
                          Historical reports calculate stock levels by processing all movements from the target period. Large date ranges may take a moment.
                        </p>
                      </div>
                    </motion.div>
                  )}

                  <div className="flex gap-3 pt-4">
                    <button 
                      onClick={() => setShowExportModal(false)}
                      className="flex-1 p-4 rounded-xl border-2 border-slate-100 text-slate-600 font-bold hover:bg-slate-50 transition-all"
                    >
                      CANCEL
                    </button>
                    <button 
                      onClick={handleFinalExport}
                      className="flex-1 p-4 rounded-xl bg-slate-900 text-white font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-200"
                    >
                      GENERATE {exportType.toUpperCase()}
                    </button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      <style dangerouslySetInnerHTML={{ __html: `
        @media print {
          @page {
            size: A4 landscape;
            margin: 0;
          }
          body * {
            visibility: hidden;
          }
          #job-cards-print-area, #job-cards-print-area * {
            visibility: visible;
          }
          #job-cards-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            display: grid !important;
            grid-template-columns: 1fr 1fr !important;
            gap: 10mm !important;
            padding: 10mm !important;
            margin: 0 !important;
            border: none !important;
            background: white !important;
          }
          .print-break-inside-avoid {
            break-inside: avoid;
          }
        }
        .custom-scrollbar::-webkit-scrollbar {
          width: 4px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: transparent;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #1e293b;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #334155;
        }
      `}} />

      {/* Mobile Bottom Navigation Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-1 py-1 flex items-center justify-around shadow-sm pb-[env(safe-area-inset-bottom,4px)]">
        <button
          onClick={() => setActiveTab('Dashboard')}
          className={cn(
            "flex flex-col items-center justify-center py-1 px-2 rounded-lg transition-colors min-w-[48px]",
            activeTab === 'Dashboard' 
              ? "text-blue-600 font-bold bg-blue-50/90" 
              : "text-slate-500 font-medium hover:text-slate-800"
          )}
        >
          <LayoutDashboard size={16} strokeWidth={activeTab === 'Dashboard' ? 2.4 : 1.8} />
          <span className="text-[9px] mt-0.5 tracking-tight">Home</span>
        </button>

        <button
          onClick={() => setActiveTab('Full Inventory')}
          className={cn(
            "flex flex-col items-center justify-center py-1 px-2 rounded-lg transition-colors min-w-[48px]",
            activeTab === 'Full Inventory' 
              ? "text-blue-600 font-bold bg-blue-50/90" 
              : "text-slate-500 font-medium hover:text-slate-800"
          )}
        >
          <Package size={16} strokeWidth={activeTab === 'Full Inventory' ? 2.4 : 1.8} />
          <span className="text-[9px] mt-0.5 tracking-tight">Inventory</span>
        </button>

        <button
          onClick={() => setActiveTab('Quick Tracker')}
          className={cn(
            "flex flex-col items-center justify-center py-1 px-2 rounded-lg transition-colors min-w-[48px] relative",
            activeTab === 'Quick Tracker' 
              ? "text-emerald-600 font-bold bg-emerald-50/90" 
              : "text-slate-500 font-medium hover:text-slate-800"
          )}
        >
          <div className={cn(
            "p-0.5 rounded-md",
            activeTab === 'Quick Tracker' ? "bg-emerald-500 text-white" : "bg-slate-100 text-slate-600"
          )}>
            <Zap size={13} strokeWidth={2.4} />
          </div>
          <span className="text-[9px] mt-0.5 tracking-tight">Optimizer</span>
        </button>

        <button
          onClick={() => setActiveTab('Pending Works')}
          className={cn(
            "flex flex-col items-center justify-center py-1 px-2 rounded-lg transition-colors min-w-[48px]",
            activeTab === 'Pending Works' 
              ? "text-blue-600 font-bold bg-blue-50/90" 
              : "text-slate-500 font-medium hover:text-slate-800"
          )}
        >
          <Clock size={16} strokeWidth={activeTab === 'Pending Works' ? 2.4 : 1.8} />
          <span className="text-[9px] mt-0.5 tracking-tight">Works</span>
        </button>

        <button
          onClick={() => setIsSidebarOpen(true)}
          className="flex flex-col items-center justify-center py-1 px-2 rounded-lg text-slate-500 hover:text-slate-800 font-medium transition-colors min-w-[48px]"
          aria-label="Open full menu"
        >
          <Menu size={16} />
          <span className="text-[9px] mt-0.5 tracking-tight">Menu</span>
        </button>
      </nav>

      {/* Offline Status Badge */}
      <OfflineIndicator />
        </div>
      </div>
    )}
    </ErrorBoundary>
  );
}
