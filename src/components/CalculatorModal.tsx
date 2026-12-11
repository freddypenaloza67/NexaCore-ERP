import React, { useState, useEffect, useCallback } from 'react';
import { X, Calculator, ArrowLeftRight, Delete } from 'lucide-react';
import { useApp } from '../AppContext';
import { formatMoney, round2 } from '../utils/formatters';

interface CalculatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const CalculatorModal: React.FC<CalculatorModalProps> = ({ isOpen, onClose }) => {
  const { state } = useApp();
  const [display, setDisplay] = useState('0');
  const [previousValue, setPreviousValue] = useState<number | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);

  const inputDigit = useCallback((digit: string) => {
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      setDisplay(prev => (prev === '0' ? digit : prev + digit));
    }
  }, [waitingForOperand]);

  const inputDecimal = useCallback(() => {
    if (waitingForOperand) {
      setDisplay('0.');
      setWaitingForOperand(false);
      return;
    }
    setDisplay(prev => (prev.includes('.') ? prev : `${prev}.`));
  }, [waitingForOperand]);

  const clearAll = useCallback(() => {
    setDisplay('0');
    setPreviousValue(null);
    setOperator(null);
    setWaitingForOperand(false);
  }, []);

  const backspace = useCallback(() => {
    setDisplay(prev => {
      if (waitingForOperand) return prev;
      return prev.length > 1 ? prev.slice(0, -1) : '0';
    });
  }, [waitingForOperand]);

  const performCalculation = (op: string, a: number, b: number): number => {
    switch (op) {
      case '+':
        return round2(a + b);
      case '-':
        return round2(a - b);
      case '*':
        return round2(a * b);
      case '/':
        return b === 0 ? 0 : round2(a / b);
      default:
        return b;
    }
  };

  const handleOperator = useCallback((nextOp: string) => {
    const inputValue = parseFloat(display) || 0;
    if (previousValue === null) {
      setPreviousValue(inputValue);
    } else if (operator && !waitingForOperand) {
      const result = performCalculation(operator, previousValue, inputValue);
      setPreviousValue(result);
      setDisplay(String(result));
    }
    setWaitingForOperand(true);
    setOperator(nextOp);
  }, [display, operator, previousValue, waitingForOperand]);

  const handleEquals = useCallback(() => {
    const inputValue = parseFloat(display) || 0;
    if (operator && previousValue !== null) {
      const result = performCalculation(operator, previousValue, inputValue);
      setDisplay(String(result));
      setPreviousValue(null);
      setOperator(null);
      setWaitingForOperand(true);
    }
  }, [display, operator, previousValue]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        inputDigit(e.key);
      } else if (e.key === '.' || e.key === ',') {
        e.preventDefault();
        inputDecimal();
      } else if (['+', '-', '*', '/'].includes(e.key)) {
        e.preventDefault();
        handleOperator(e.key);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEquals();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        backspace();
      } else if (e.key.toLowerCase() === 'c') {
        e.preventDefault();
        clearAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, inputDigit, inputDecimal, handleOperator, handleEquals, backspace, clearAll]);

  if (!isOpen) return null;

  const currentNum = parseFloat(display) || 0;
  const rate = state.exchangeRate.rate || 1;
  const asBs = round2(currentNum * rate);
  const asUsd = round2(currentNum / rate);

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="erp-modal w-full max-w-sm overflow-hidden">
        <div className="erp-modal-header px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Calculator size={18} className="text-[var(--erp-tomato-500)]" />
            <h2 className="font-bold text-sm">Calculadora Rápida [F9]</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/75 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Cerrar calculadora"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          {/* Display */}
          <div className="erp-surface-alt p-3.5 text-right space-y-1">
            <div className="text-[11px] font-mono text-[var(--erp-text-muted)] h-4">
              {previousValue !== null && operator ? `${previousValue} ${operator}` : ''}
            </div>
            <div className="text-3xl font-extrabold font-mono tabular-nums text-[var(--erp-text-primary)] truncate">
              {display}
            </div>
            <div className="pt-2 border-t border-[var(--erp-border)] flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="text-[var(--erp-fir-text)] font-semibold">
                {currentNum} USD = {formatMoney(asBs, 'BS')}
              </span>
              <span className="text-[var(--erp-tomato-600)] font-semibold">
                {currentNum} Bs = {formatMoney(asUsd, 'USD')}
              </span>
            </div>
          </div>

          {/* Quick Convert Buttons */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setDisplay(String(asBs));
                setWaitingForOperand(true);
              }}
              className="erp-btn-secondary py-1.5 text-[11px] justify-center"
            >
              <ArrowLeftRight size={13} />
              <span>USD a Bs.</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setDisplay(String(asUsd));
                setWaitingForOperand(true);
              }}
              className="erp-btn-secondary py-1.5 text-[11px] justify-center"
            >
              <ArrowLeftRight size={13} />
              <span>Bs. a USD</span>
            </button>
          </div>

          {/* Keypad */}
          <div className="grid grid-cols-4 gap-2">
            <button type="button" onClick={clearAll} className="erp-btn-accent py-3 text-sm font-extrabold">
              C
            </button>
            <button type="button" onClick={backspace} className="erp-btn-secondary py-3 text-sm">
              <Delete size={16} />
            </button>
            <button type="button" onClick={() => handleOperator('/')} className="erp-btn-secondary py-3 text-base font-bold">
              ÷
            </button>
            <button type="button" onClick={() => handleOperator('*')} className="erp-btn-secondary py-3 text-base font-bold">
              ×
            </button>

            {['7', '8', '9'].map(n => (
              <button key={n} type="button" onClick={() => inputDigit(n)} className="erp-btn-secondary py-3 text-base font-mono font-bold">
                {n}
              </button>
            ))}
            <button type="button" onClick={() => handleOperator('-')} className="erp-btn-secondary py-3 text-base font-bold">
              −
            </button>

            {['4', '5', '6'].map(n => (
              <button key={n} type="button" onClick={() => inputDigit(n)} className="erp-btn-secondary py-3 text-base font-mono font-bold">
                {n}
              </button>
            ))}
            <button type="button" onClick={() => handleOperator('+')} className="erp-btn-secondary py-3 text-base font-bold">
              +
            </button>

            {['1', '2', '3'].map(n => (
              <button key={n} type="button" onClick={() => inputDigit(n)} className="erp-btn-secondary py-3 text-base font-mono font-bold">
                {n}
              </button>
            ))}
            <button type="button" onClick={handleEquals} className="erp-btn-primary row-span-2 text-lg font-extrabold">
              =
            </button>

            <button type="button" onClick={() => inputDigit('0')} className="erp-btn-secondary col-span-2 py-3 text-base font-mono font-bold">
              0
            </button>
            <button type="button" onClick={inputDecimal} className="erp-btn-secondary py-3 text-base font-mono font-bold">
              .
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
