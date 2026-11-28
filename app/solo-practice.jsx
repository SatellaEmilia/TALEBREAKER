"use client";

import { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { ACTS, CLASSES, DIFFICULTIES, MAX_FLOORS, getClass, getDifficulty } from '../src/game/engine.js';
import GameSelect from './game-select';
import './solo-practice.css';

const PRACTICE_ENDPOINT = '/api/coop/solo-practice';
const PRACTICE_SIGN_IN = '/signin-with-chatgpt?return_to=%2Fpractice';
const PRACTICE_SIGN_OUT = '/signout-with-chatgpt?return_to=%2Fpractice';

export default function SoloPracticePicker({ lang = 'en', floor = 1, classId = 'hanuman', difficulty = 'standard', onStart, onPlayerAccessRequired }) {
  const t = (en, th) => lang === 'th' ? th : en;
  const id = useId();
  const [access, setAccess] = useState(null);
  const [accessFailed, setAccessFailed] = useState(false);
  const [check, setCheck] = useState(0);
  const [starting, setStarting] = useState(false);
  const [startFailed, setStartFailed] = useState(false);
  const submission = useRef(null);

  useEffect(() => {
    const controller = new AbortController();
    async function loadAccess() {
      try {
        const response = await fetch(PRACTICE_ENDPOINT, { cache: 'no-store', credentials: 'same-origin', signal: controller.signal });
        if (!response.ok) throw new Error('Stage access check failed');
        const result = await response.json();
        if (typeof result?.admin !== 'boolean' || typeof result?.signedIn !== 'boolean') throw new Error('Invalid stage access response');
        if (!controller.signal.aborted) setAccess(result);
      } catch {
        if (!controller.signal.aborted) setAccessFailed(true);
      }
    }
    loadAccess();
    return () => {
      controller.abort();
      submission.current?.abort();
      submission.current = null;
    };
  }, [check]);

  function retryAccess() {
    setAccess(null);
    setAccessFailed(false);
    setCheck(value => value + 1);
  }

  async function startPractice(event) {
    event.preventDefault();
    if (!access?.admin || submission.current) return;
    const form = new FormData(event.currentTarget);
    const controller = new AbortController();
    submission.current = controller;
    setStarting(true);
    setStartFailed(false);
    try {
      const response = await fetch(PRACTICE_ENDPOINT, {
        method: 'POST',
        cache: 'no-store',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ floor: Number(form.get('floor')), classId: form.get('classId'), difficulty: form.get('difficulty') }),
        signal: controller.signal,
      });
      if (response.status === 401) {
        if (!controller.signal.aborted) onPlayerAccessRequired();
        return;
      }
      if (response.status === 403) {
        if (!controller.signal.aborted) retryAccess();
        return;
      }
      if (!response.ok) throw new Error('Stage launch failed');
      const { run } = await response.json();
      if (!run || typeof run !== 'object') throw new Error('Invalid practice run');
      if (!controller.signal.aborted) onStart(run);
    } catch {
      if (!controller.signal.aborted) setStartFailed(true);
    } finally {
      if (submission.current === controller) {
        submission.current = null;
        setStarting(false);
      }
    }
  }

  return <div className="solo-practice-picker">
    {access?.admin ? <form onSubmit={startPractice}>
      <p>{t('Choose where to begin a single-player practice run.', 'เลือกด่านเริ่มต้นสำหรับการฝึกซ้อมแบบผู้เล่นเดี่ยว')}</p>
      <div className="solo-practice-options">
        <div className="solo-practice-field">
          <label htmlFor={`${id}-floor`}>{t('Stage', 'ด่าน')}</label>
          <GameSelect id={`${id}-floor`} name="floor" disabled={starting}
            defaultValue={Number.isInteger(floor) && floor >= 1 && floor <= MAX_FLOORS ? floor : 1}
            options={ACTS.map(act => ({
              label: t(act.name, act.nameTh),
              options: Array.from({ length: act.endFloor - act.startFloor + 1 }, (_, index) => {
                const stage = act.startFloor + index;
                return { value: stage, label: `${t('Stage', 'ด่าน')} ${stage}` };
              }),
            }))} />
        </div>
        <div className="solo-practice-field">
          <label htmlFor={`${id}-legend`}>{t('Legend', 'ตัวละคร')}</label>
          <GameSelect id={`${id}-legend`} name="classId" defaultValue={getClass(classId).id} disabled={starting}
            options={Object.values(CLASSES).map(legend => ({ value: legend.id, label: t(legend.name, legend.nameTh) }))} />
        </div>
        <div className="solo-practice-field">
          <label htmlFor={`${id}-difficulty`}>{t('Difficulty', 'ระดับความยาก')}</label>
          <GameSelect id={`${id}-difficulty`} name="difficulty" defaultValue={getDifficulty(difficulty).id} disabled={starting}
            options={Object.values(DIFFICULTIES).map(level => ({ value: level.id, label: t(level.name, level.nameTh) }))} />
        </div>
      </div>
      {startFailed && <p className="solo-practice-error" role="alert">{t('Could not start practice. Try again.', 'เริ่มฝึกซ้อมไม่ได้ กรุณาลองอีกครั้ง')}</p>}
      <button className="gold-button" disabled={starting} type="submit">
        {starting ? t('Starting practice…', 'กำลังเริ่มฝึกซ้อม…') : t('Start practice', 'เริ่มฝึกซ้อม')}<ArrowRight size={16} aria-hidden="true" />
      </button>
    </form> : accessFailed ? <div className="solo-practice-gate">
      <p className="solo-practice-error" role="alert">{t('Could not check stage access. Try again.', 'ตรวจสอบสิทธิ์เข้าด่านไม่ได้ กรุณาลองอีกครั้ง')}</p>
      <button className="gold-button" type="button" onClick={retryAccess}>{t('Try again', 'ลองอีกครั้ง')}</button>
    </div> : access ? <div className="solo-practice-gate">
      <p>{access.signedIn ? t('Switch to the administrator account to test stages.', 'สลับไปใช้บัญชีผู้ดูแลเพื่อทดสอบด่าน')
        : t('Sign in with the administrator ChatGPT account to test stages.', 'เข้าสู่ระบบด้วยบัญชี ChatGPT ของผู้ดูแลเพื่อทดสอบด่าน')}</p>
      <a className="gold-button" href={access.signedIn ? PRACTICE_SIGN_OUT : PRACTICE_SIGN_IN} target="_top">
        {access.signedIn ? t('Switch account', 'สลับบัญชี') : t('Sign in with ChatGPT', 'เข้าสู่ระบบด้วย ChatGPT')}<ArrowRight size={16} aria-hidden="true" />
      </a>
    </div> : <p role="status">{t('Checking stage access…', 'กำลังตรวจสอบสิทธิ์เข้าด่าน…')}</p>}
    <button className="text-button solo-practice-back" type="button" onClick={() => window.location.assign('/')}><ArrowLeft size={15} aria-hidden="true" />{t('Back to title', 'กลับหน้าเกม')}</button>
  </div>;
}
