import i18n from '../i18n/index.ts';
import { voiceMoment } from '../domain/kayoVoice.ts';
import type { AlarmDraft } from '../domain/types.ts';

/** Isi balon Kayo di layar alarm; `\n` memisahkan dua baris balon. Dibaca `KayoVoice` di sisi Android. */
export interface AlarmVoice {
  call: string[];
  fact: string[];
  /** Setelah ditunda, sisa waktu di `fact` sudah tidak benar. */
  lateFact: string[];
  go: string[];
  bye: string;
  /** Urutannya sama dengan `KayoReaction.STOP`. */
  stop: string[];
  /** Reaksi tunda: kaget dulu, lalu menurut. Urutannya sama dengan `KayoReaction.NAP`. */
  napAsk: string[];
  napYes: string[];
}

export interface VoiceFacts {
  minutes: number;
  /** Kosong untuk alarm uji coba. */
  offsetMin?: number;
  lead?: string;
  start?: string;
  due?: string;
}

const MORNING = { from: 4, to: 8 };

const lines = <T = string[]>(key: string, options?: Record<string, unknown>) =>
  i18n.t(`notif.alarm.shout.${key}`, { ...options, returnObjects: true }) as unknown as T;

const capital = (text: string) => text[0]!.toUpperCase() + text.slice(1);

function speech(d: AlarmDraft, facts: VoiceFacts): Pick<AlarmVoice, 'call' | 'fact' | 'lateFact' | 'go'> {
  if (facts.offsetMin === undefined) {
    const fact = lines('factTest');
    return { call: lines('callEvent'), fact, lateFact: fact, go: lines('goTest') };
  }
  const moment = voiceMoment(d.targetType === 'TASK' ? 'task' : 'event', facts.offsetMin);
  const values = { title: d.title, lead: facts.lead, time: facts.start, due: facts.due, room: d.context?.room };

  if (d.targetType === 'TASK') {
    const lateFact = lines('factTask', values);
    const first = lines<string>(moment === 'taskNow' ? 'factTaskNow' : 'factTaskLead', values);
    return {
      call: lines(moment === 'taskLater' ? 'callTask' : 'callTaskSoon'),
      fact: [first, ...lateFact],
      lateFact,
      go: lines('goTask'),
    };
  }

  const hour = new Date(d.fireAt).getHours();
  const morning = hour >= MORNING.from && hour < MORNING.to;
  const lateFact = [lines<string>('factStart', values), ...(d.context?.room ? [lines<string>('factRoom', values)] : [])];
  const first = lines<string>(moment === 'eventNow' ? 'factEventNow' : 'factEventLead', values);
  const go = { eventNow: 'goNow', eventSoon: morning ? 'goMorning' : 'goEvent', eventLater: 'goLater' } as const;
  return {
    call: lines(morning ? 'callMorning' : moment === 'eventNow' ? 'callNow' : 'callEvent'),
    fact: [capital(first), ...lateFact],
    lateFact,
    go: lines(go[moment as keyof typeof go]),
  };
}

export function alarmVoice(d: AlarmDraft, facts: VoiceFacts): AlarmVoice {
  return {
    ...speech(d, facts),
    bye: lines<string>('bye'),
    stop: lines('stop'),
    napAsk: lines('napAsk', { min: facts.minutes }),
    napYes: lines('napYes', { min: facts.minutes }),
  };
}
