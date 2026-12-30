import type {Meta} from './components/Palette'
import {validRepeat} from './schedule'
import {validPlan,readSession,syncToday,type SavedPlan} from './routines'
import {Insights} from './components/Insights'
import './features.css'
import {
  CostEditor, kostenEntwurf, kostenSpeichern
} from './components/CostEditor';
import type { KostenEntwurf } from './components/CostEditor';
import {archiveFolder} from './folderArchive';
import {LevelSettings,plan} from './components/LevelSettings';
import {Archive} from './components/Archive';
import type {Extra} from './types';
import {purpose,writeValue} from './trackerLogic';
import {Capacitor,registerPlugin} from '@capacitor/core';
const backupPlugin=registerPlugin<{save(data:{filename:string;content:string}):Promise<void>}>('HollowBackup');
import HollowScene from "./HollowScene";
import { useEffect as usePageEffect, useRef as usePageRef } from "react";
import { Sun } from 'lucide-react';
import { TimerSettings, Status } from './components/TrainingTools';
import { TodaySettingsTree } from './components/TodaySettingsTree';
import { usePersistenceSync } from './usePersistenceSync';
import { localDate, sorted, formatDate, formatDateTime, valueExists, clone, newId } from './utils';
import { browserAppPlatform } from './appPlatform';
import { QueryClientProvider } from '@tanstack/react-query';
import { queryClient } from './queryClient';
import {
  loadStructureData,
  loadDaysData,
  loadBackupInfoData,
  saveStructureData,
  saveDaysData,
  saveBackupInfoData,
} from './dataStore';
import { createHistoryActions } from './historyActions';
import { createCategoryActions } from './categoryActions';
import { pageFromPath, pathForPage } from './navigation';
import { useAppNavigation } from './useAppNavigation';
import { WebAppRouter } from './components/WebAppRouter';
import { createBackup, serializeBackup, parseBackup, prepareBackupImport } from './backupService';
import { normalizeStructure, mergeStructure, makeTracker } from './structureService';
import {
  toggleStructureStatus,

  deleteStructureElement,
} from './structureMutations';
import { browserDialogs } from './platform';
import { browserFilePlatform, readFileText, type ImportFile } from './filePlatform';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  ChevronDown,
  CircleHelp,
  CircleOff,
  Clock3,
  Download,
  Dumbbell,
  Eye,
  FileJson,
  Folder,
  FolderOpen,
  History,

  Moon,
  Palette,
  Pencil,
  Plus,
  RotateCcw,
  Save,
  Settings,
  ShieldCheck,
  Trash2,
  Utensils,
  X,
} from 'lucide-react';
import { BarChart3 } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Toaster } from '@/components/ui/toaster';
import { TooltipProvider } from '@/components/ui/tooltip';

import type {
  Bereich,
  Datenquelle,
  DiaetModus,
  Eingabetyp,
  ElementTyp,
  ExterneAnbindung,
  Feldwert,
  Formularwert,
  ImportKonflikt,
  ImportVorschau,
  Kategorie,
  ModalState,
  PageId,
  Sicherungsinfo,
  Struktur,
  Tagesdatensatz,
  Tracker,
  TrackerDatentyp,
  TrackerTyp,
  Wertebereich,
} from './types';

type NavItem = { id: PageId; label: string; icon: LucideIcon };


const navigation: NavItem[] = [
  { id: 'heute', label: 'Heute', icon: Sun },
  { id: 'sport', label: 'Sport', icon: Dumbbell },
  { id: 'ernaehrung', label: 'Ernährung', icon: Utensils },
  { id: 'tracker', label: 'Tracker', icon: Activity },
  { id: 'verlauf', label: 'Verlauf', icon: History },
  { id: 'statistik', label: 'Statistik', icon: BarChart3 },
  { id: 'einstellungen', label: 'Einstellungen', icon: Settings },
];

function loadStructure(): Struktur {
  return normalizeStructure(loadStructureData());
}

function loadDays(): Tagesdatensatz[] {
  return loadDaysData();
}

function loadBackupInfo(): Sicherungsinfo {
  return loadBackupInfoData();
}
import {
  emptyRecord,
  getAllTrackers,
  mergeRecords,
  recordValue,
  summaryFor,
} from './records';

import { EmptyState, SectionHeader } from './components/Common';

import { TreeView } from './components/TreeView';

import { InputField } from './components/InputField';

import { DayForm } from './components/DayForm';
import { SportView } from './components/SportView';

import { DayDetail } from './components/DayDetail';
import { StatisticsView } from './components/StatisticsView';

import { DeleteModal, Modal } from './components/Modals';
import { useImportExportState } from './hooks/useImportExportState';
import { AdminItem } from './components/AdminItem';
import { JsonFilePicker } from './components/JsonFilePicker';

function Home() {
  const { location, navigate } = useAppNavigation();
  const [structure, setStructure] = useState<Struktur>(loadStructure);
  const [days, setDays] = useState<Tagesdatensatz[]>(loadDays);
  
  useEffect(()=>{
    const today=localDate()
    setDays(current=>syncToday(current,structure.tracker,today))
  },[structure.tracker])
  const [selectedDate, setSelectedDate] = useState(localDate);
  useEffect(()=>{
    let today=localDate();
    const refresh=()=>{
      const next=localDate();
      if(today===next)return;
      const previous=today;
      today=next;
      setSelectedDate(current=>current===previous?next:current);
    };
    const timer=window.setInterval(refresh,30000);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',refresh)};
  },[]);
  const [success, setSuccess] = useState('');
  const [settingsView, setSettingsView] = useState<'root' | 'today' | 'sport' | 'ernaehrung' | 'archiv'>('root');
  const [draft,setDraft]=useState<Extra>({});
  const [costRows,setCostRows]=useState<KostenEntwurf[]>([]);
  const [modal, setModal] = useState<ModalState>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ type: ElementTyp; id: string; name: string } | null>(null);
  const {
    backupInfo,
    setBackupInfo,
    importPreview,
    setImportPreview,
    importDecisions,
    setImportDecisions,
    importMessage,
    setImportMessage,
  } = useImportExportState(loadBackupInfo);

  const [detailRecord, setDetailRecord] = useState<Tagesdatensatz | null>(null);
  const [modalName, setModalName] = useState('');
  const [parentId, setParentId] = useState('');
  const [inputType, setInputType] = useState<Eingabetyp>('Text');
  const [dataType, setDataType] = useState<TrackerDatentyp>('Messwert');
  const [trackerTyp, setTrackerTyp] = useState<TrackerTyp>('standard');
  const [erfassungsart, setErfassungsart] =
    useState<'einzelwert' | 'saetze'>('einzelwert');
  const [gewichtAktiv, setGewichtAktiv] = useState(false);
  const [trainingsgewicht, setTrainingsgewicht] = useState('');
  const [selbsteinschaetzungAktiv, setSelbsteinschaetzungAktiv] =
    useState(false);
  const [selbsteinschaetzungName, setSelbsteinschaetzungName] =
    useState('Selbsteinschätzung');
  const page: PageId = pageFromPath(location);
  const go = (next: PageId) => navigate(pathForPage(next));

  const htPreviousPage = usePageRef(page);

  usePageEffect(() => {
    if (htPreviousPage.current === page) return;
    htPreviousPage.current = page;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const main = document.querySelector("main.app-main");
    if (!main?.animate) return;

    const animation = main.animate([
      { opacity: 0.45, transform: "translateX(12px)" },
      { opacity: 1, transform: "translateX(0)" }
    ], {
      duration: 280,
      easing: "cubic-bezier(0.22, 1, 0.36, 1)"
    });

    return () => animation.cancel();
  }, [page]);


  const { ready, failed } = usePersistenceSync({
    structure,
    days,
    backupInfo,
    saveStructure: saveStructureData,
    saveDays: saveDaysData,
    saveBackupInfo: saveBackupInfoData,
  });
  useEffect(() => {
    browserAppPlatform.setTitle(
      `HollowTrack – ${navigation.find((item) => item.id === page)?.label || 'Heute'}`,
    );
  }, [page]);
  const counts = useMemo(() => ({ categories: structure.kategorien.length, areas: structure.bereiche.length, trackers: structure.tracker.length }), [structure]);
  const activeTrackerCount = structure.tracker.filter((item) => item.aktiv).length;
  const sortedDays = useMemo(() => [...days].sort((a, b) => b.datum.localeCompare(a.datum)), [days]);
  const flattenedItems = useMemo(
    () =>
      sorted(structure.kategorien).filter(c=>!c.archive).flatMap((category) => [
        {
          type: 'kategorie' as ElementTyp,
          id: category.id,
          name: category.name,
          active: category.aktiv,
          label: 'Kategorie',
          className: '',
        },
        ...category.bereichIds.flatMap((areaId) => {
          const area = structure.bereiche.find(
            (item) => item.id === areaId,
          );

          if (!area||area.archive) return [];

          return [
            {
              type: 'bereich' as ElementTyp,
              id: area.id,
              name: area.name,
              active: area.aktiv,
              label: `Bereich in „${category.name}“`,
              className: 'verwaltungseintrag--unterordner',
            },
            ...area.trackerIds.flatMap((trackerId) => {
              const tracker = structure.tracker.find(
                (item) => item.id === trackerId,
              );

              if (!tracker||tracker.archive) return [];

              return [{
                type: 'tracker' as ElementTyp,
                id: tracker.id,
                name: tracker.name,
                active: tracker.aktiv,
                label: `Tracker in „${area.name}“`,
                className: 'verwaltungseintrag--tracker',
              }];
            }),
          ];
        }),
      ]),
    [structure],
  );

  const trackerItems = structure.tracker.filter(t=>!t.archive&&!structure.bereiche.some(a=>a.trackerIds.includes(t.id))).map((item) => ({
    type: 'tracker' as ElementTyp,
    id: item.id,
    name: item.name,
    active: item.aktiv,
    label: `${item.typ} · ${
      structure.bereiche.filter((area) =>
        area.trackerIds.includes(item.id),
      ).length
    } Bereiche`,
    className: 'verwaltungseintrag--tracker',
  }));

  const showSuccess = (message: string) => {
    setSuccess(message);
    browserAppPlatform.schedule(() => setSuccess(''), 3500);
  };
  const openCreate = (type: ElementTyp) => {setDraft({});setCostRows([]); const category = structure.kategorien.find((item) => item.aktiv); const area = structure.bereiche.find((item) => item.aktiv); setModalName(''); setParentId(type === 'bereich' ? category?.id || '' : type === 'tracker' ? area?.id || '' : ''); setInputType('Text'); setDataType('Messwert'); setErfassungsart('einzelwert'); setTrackerTyp('standard'); setGewichtAktiv(false); setTrainingsgewicht('');
    setSelbsteinschaetzungAktiv(false);
    setSelbsteinschaetzungName('Selbsteinschätzung');
    setModal({ mode: 'create', type }); };
  const openRename = (type: ElementTyp, id: string, name: string) => { if (type === 'tracker') return; setModalName(name); setParentId(''); setModal({ mode: 'rename', type, id }); };
  const openMoveArea = (id: string) => {
    const currentCategory = structure.kategorien.find((category) => category.bereichIds.includes(id));
    const target = structure.kategorien.find((category) => category.aktiv && category.id !== currentCategory?.id);
    if (!target) { showSuccess('Es gibt keine andere aktive Kategorie zum Verschieben.'); return; }
    setModalName('');
    setParentId(target.id);
    setModal({ mode: 'move', type: 'bereich', id });
  };
  const openEditTracker = (item: Tracker) => {
    setDraft({
      repeat:item.repeat,scaleMin:item.scaleMin,scaleMax:item.scaleMax,notePlus:item.notePlus,metrics:item.metrics,
      einheit:item.einheit,optionen:item.optionen});
    setCostRows(kostenEntwurf(item.kostenFavoriten)); setModalName(item.name); setParentId(structure.bereiche.find((area) => area.trackerIds.includes(item.id))?.id || ''); setInputType(item.typ); setDataType(item.datentyp); setErfassungsart(item.erfassungsart ?? 'einzelwert'); setTrackerTyp(item.trackerTyp ?? (item.erfassungsart === 'saetze' ? 'training' : 'standard')); setGewichtAktiv(
    item.trainingsgewichtAktiv ??
      item.trainingsgewicht !== undefined,
  );
  setTrainingsgewicht(''); setModal({ mode: 'edit', type: 'tracker', id: item.id }); };
  const openEditStructureItem = (item: any) => {
    if (item.type === 'tracker') {
      const tracker = structure.tracker.find(
        (candidate) => candidate.id === item.id,
      );
      if (tracker) openEditTracker(tracker);
      return;
    }

    if (item.type === 'kategorie') {
      const category = structure.kategorien.find(
        (candidate) => candidate.id === item.id,
      );
      if (!category) return;

      setModalName(category.name);
      setParentId('');
      setSelbsteinschaetzungAktiv(
        category.selbsteinschaetzungAktiv ?? false,
      );
      setSelbsteinschaetzungName(
        category.selbsteinschaetzungName ?? 'Selbsteinschätzung',
      );
      setModal({
        mode: 'edit',
        type: 'kategorie',
        id: category.id,
      });
      return;
    }

    if (item.type === 'bereich') {
      const area = structure.bereiche.find(
        (candidate) => candidate.id === item.id,
      );
      if (!area) return;

      const category = structure.kategorien.find((candidate) =>
        candidate.bereichIds.includes(area.id),
      );

      setModalName(area.name);
      setParentId(category?.id ?? '');
      setModal({
        mode: 'edit',
        type: 'bereich',
        id: area.id,
      });
    }
  };

  const [showPalette,setPalette]=useState(false)
 const cycleCategoryIcon=(id:string)=>{
 const c=structure.kategorien.find(x=>x.id===id)
 if(c){setPalette(true);openEditStructureItem({...c,type:'kategorie'})}
 }
  const { moveCategory } = createCategoryActions(setStructure);

  const submitModal = (meta:Meta,templates?:SavedPlan[]) => {
    const special=trackerTyp==="routine"||dataType==="Häkchen";
    if(modal?.type==='tracker'&&trackerTyp==='routine'&&meta.routine){
      const tasks=meta.routine.tasks.map(t=>({...t,name:t.name.trim()}))
      meta={...meta,routine:{...meta.routine,tasks}}
    }
    const costFavorites=kostenSpeichern(costRows);
    if(modal?.type==='tracker' && trackerTyp==='kosten' &&
       costFavorites===null){
      window.alert('Bitte alle Favoriten mit Name und gültigem Preis ausfüllen.');
      return;
    }
    const details={...draft,...meta,repeat:dataType==='Häkchen'?draft.repeat:undefined,
      ...(trackerTyp==='kosten'
        ?{kostenFavoriten:costFavorites??[]}
        :{}),
      einheit:trackerTyp==='routine'?'%':special?undefined:trackerTyp==='kosten'?'€':
        trackerTyp==='notiz'?undefined:draft.einheit?.trim(),
      optionen:Array.from(new Set(draft.optionen?.map(o=>o.trim()).filter(Boolean)??[])),
      trainingsgewichtAktiv:trackerTyp==='training'&&gewichtAktiv
    };
    const value = modalName.trim(); if (!modal || (modal.mode !== 'move' && !value)) return;
    setStructure((current) => {
      const next = clone(current);
      if(templates)next.routineTemplates=templates
      if (modal.mode === 'move') {
        const sourceCategory = next.kategorien.find((category) => category.bereichIds.includes(modal.id));
        const targetCategory = next.kategorien.find((category) => category.id === parentId);
        if (sourceCategory && targetCategory && sourceCategory.id !== targetCategory.id) {
          sourceCategory.bereichIds = sourceCategory.bereichIds.filter((areaId) => areaId !== modal.id);
          targetCategory.bereichIds.push(modal.id);
          const area = next.bereiche.find((item) => item.id === modal.id);
          if (area) area.position = targetCategory.bereichIds.length;
        }
      } else if (modal.mode === 'rename') {
        const target = modal.type === 'kategorie' ? next.kategorien.find((item) => item.id === modal.id) : next.bereiche.find((item) => item.id === modal.id);
        if(target){
 if('bereichIds' in target)target.zweck=purpose(target);
 Object.assign(target,meta);target.name=value;
}
      } else if (modal.mode === 'edit') {
        if (modal.type === 'kategorie') {
          const category = next.kategorien.find((item) => item.id === modal.id);
          if (category) {
            Object.assign(category,meta);category.zweck=purpose(category);category.name=value;
            category.selbsteinschaetzungAktiv =
              selbsteinschaetzungAktiv;
            category.selbsteinschaetzungName =
              selbsteinschaetzungName.trim() || 'Selbsteinschätzung';
          }
          return next;
        }

        if (modal.type === 'bereich') {
          const area = next.bereiche.find((item) => item.id === modal.id);
          if (area) {
            Object.assign(area,meta);area.name = value;

            const oldCategory = next.kategorien.find((category) =>
              category.bereichIds.includes(area.id),
            );
            const newCategory = next.kategorien.find(
              (category) => category.id === parentId,
            );

            if (newCategory && oldCategory?.id !== newCategory.id) {
              if (oldCategory) {
                oldCategory.bereichIds = oldCategory.bereichIds.filter(
                  (areaId) => areaId !== area.id,
                );
              }

              if (!newCategory.bereichIds.includes(area.id)) {
                newCategory.bereichIds.push(area.id);
              }

              area.position = newCategory.bereichIds.length;
            }
          }
          return next;
        }

        const target = next.tracker.find((item) => item.id === modal.id);
        if (target) { target.name = value; target.typ = inputType; target.datentyp = dataType; target.erfassungsart = erfassungsart; target.trackerTyp = trackerTyp;
          Object.assign(target,details);
          delete target.trainingsgewicht; if (parentId) { const area = next.bereiche.find((item) => item.id === parentId); 
if(area&&!area.trackerIds.includes(target.id)){
  for(const b of next.bereiche)b.trackerIds=b.trackerIds.filter(id=>id!==target.id);
  area.trackerIds.push(target.id);
} } }
      } else if (modal.type === 'kategorie') next.kategorien.push({ id: newId('kategorie'),
 zweck:settingsView==='today'?'heute':settingsView==='root'||settingsView==='archiv'?undefined:settingsView,
 name: value, ...meta, aktiv: true, position: next.kategorien.length + 1, bereichIds: [],
        selbsteinschaetzungAktiv,
        selbsteinschaetzungName:
          selbsteinschaetzungName.trim() || 'Selbsteinschätzung'
      });
      else if (modal.type === 'bereich') { const category = next.kategorien.find((item) => item.id === parentId); if (category) { const id = newId('bereich'); category.bereichIds.push(id); next.bereiche.push({ id, name: value, ...meta, aktiv: true, position: category.bereichIds.length, trackerIds: [] }); } }
      else { const area = next.bereiche.find((item) => item.id === parentId); const item = makeTracker(
            newId('tracker'),
            value,
            inputType,
            dataType,
            next.tracker.length + 1,
            undefined,
            undefined,
            erfassungsart,
            trackerTyp,
          );
              Object.assign(item,details);
              next.tracker.push(item); if (area && !area.trackerIds.includes(item.id)) area.trackerIds.push(item.id); }
      return next;
    });
    setPalette(false);setModal(null);
  };
  const toggleStatus = (type: ElementTyp, id: string) =>
    setStructure((current) => toggleStructureStatus(current, type, id));
  

function archiveGroup(kind:'kategorie'|'bereich',id:string,name:string){
  const reason=window.prompt('„'+name+'“ mit allen enthaltenen Trackern archivieren? Alle Einträge bleiben erhalten. Grund (optional)','');

  if(reason===null)return;

  setStructure(old=>archiveFolder(old,kind,id,reason));
  showSuccess(name+' wurde archiviert.');
}

function archiveTracker(t:Tracker){
  const reason=window.prompt('„'+t.name+'“ archivieren? Alle Einträge bleiben erhalten. Grund (optional)','');
  if(reason===null)return;
  const a=structure.bereiche.find(b=>b.trackerIds.includes(t.id));
  const c=structure.kategorien.find(k=>k.bereichIds.includes(a?.id??''));

  const archive={date:localDate(),reason:reason.trim(),areaId:a?.id??'',
    area:a?.name??'Ohne Bereich',category:c?.name??'Ohne Kategorie'};

  setStructure(old=>({...old,tracker:old.tracker.map(v=>
    v.id===t.id?{...v,aktiv:false,archive}:v)}));

  showSuccess('Tracker archiviert');
}

const confirmDelete = () => {
    
    if(!deleteTarget||deleteTarget.type==='tracker')return;

    const ids=deleteTarget.type==='bereich'?[deleteTarget.id]:
      structure.kategorien.find(c=>c.id===deleteTarget.id)?.bereichIds??[];

    if(structure.bereiche.some(a=>ids.includes(a.id)&&a.trackerIds.length)){
      setDeleteTarget(null);
      window.alert('Hier gibt es noch Tracker. Verschiebe sie zuerst. Archivierte Tracker kannst du in einem anderen Bereich reaktivieren.');
      return;
    }

    setStructure((current) =>
      deleteStructureElement(current, deleteTarget.type, deleteTarget.id),
    );

    setDeleteTarget(null);
  };

  const updateDay = (apply: (next: Tagesdatensatz) => void) => {
    if (!selectedDate) return;
    setDays(current => {
      const previous = current.find(day => day.datum === selectedDate);
      const next = previous ? clone(previous) : emptyRecord(selectedDate);
      apply(next);
      next.geaendertAm = new Date().toISOString();
      return previous ? current.map(day => day === previous ? next : day) : [...current, next];
    });
  };

  const saveField = (id: string, value: Formularwert, note = false) => updateDay(next => {
    if (note) {
      next.kategorieNotizen ??= {};
      if (!Object.keys(next.kategorieNotizen).length && next.notizen) {
        const first = structure.kategorien.filter(c => c.aktiv && purpose(c)==='heute')
          .sort((a,b) => a.position-b.position)[0]?.id ?? id;
        next.kategorieNotizen[first] = next.notizen;
      }
      next.kategorieNotizen[id] = String(value ?? '');
      next.notizen = structure.kategorien.map(c => {
        const text = next.kategorieNotizen?.[c.id];
        return text ? c.name + ':\n' + text : '';
      }).filter(Boolean).join('\n\n');
      return;
    }

    const tracker=structure.tracker.find(t=>t.id===id.split('::')[0]);
    if(tracker&&!tracker.archive)writeValue(next,tracker,id,value);
  });

  const saveSport = (level: number, kind: string, key?: string, value = '', done?: boolean, weight?: string) =>
    updateDay(next => {
      const events = next.ereignisse;
      const legacy = events['sport-trainingsstufe'] !== undefined;
      events['sport-trainingsstufe'] = String(level);
      if (kind) events['sport-trainingsart'] = kind;
      else delete events['sport-trainingsart'];
      
      if(done!==undefined){
        events['sport-abgeschlossen']=done;
        if(done){
          const cfg=plan(structure.levels,level);
          events['sport-plan-sets']=cfg.sets;
          events['sport-plan-rest']=cfg.rest;
        }
      }
      else if (!legacy) events['sport-abgeschlossen'] = false;
      if (!key) return;
      if (value && key.includes('::satz-') && weight && Number.isFinite(Number(weight))) {
        next.messwerte[key.split('::')[0]+'::gewicht'] = Number(weight);
      }

      const tracker=structure.tracker.find(t=>t.id===key.split('::')[0]);
      if(tracker&&!tracker.archive)writeValue(next,tracker,key,value);
    });

  const {
    resetDay,
    selectHistoryDay,
    deleteHistoryDay,
  } = createHistoryActions({
    setSuccess,
    setSelectedDate,
    setDetailRecord,
    setDays,
    goHome: () => go('heute'),
    showSuccess,
  });

  const [notice,setNotice]=useState('');
  const exportData=async()=>{
    try{
      const now=new Date().toISOString();
      const filename='hollowtrack-'+now.slice(0,19).replace(/:/g,'-')+'Z.json';
      const content=serializeBackup(createBackup(structure,days,now));

      setNotice('Speicherort auswählen …');

      if(Capacitor.getPlatform()==='android'){
        await backupPlugin.save({filename,content});
      }else if(typeof (window as any).showSaveFilePicker==='function'){
        const file=await (window as any).showSaveFilePicker({suggestedName:filename});
        const writer=await file.createWritable();
        await writer.write(content);
        await writer.close();
      }else{
        browserFilePlatform.saveFile({filename,content,mimeType:'application/json'});
        setNotice('Download angefordert. Bitte in den Browser-Downloads prüfen: '+filename);
        return;
      }

      setBackupInfo(current=>({...current,letzteSicherung:now}));
      setNotice('JSON im gewählten Speicherort gespeichert.');

    }catch(error:any){
      setNotice(error?.code==='CANCEL'||error?.name==='AbortError'?
        'Speichern abgebrochen.':'Sicherung fehlgeschlagen. Bitte erneut versuchen.');
    }
  };
  const prepareImport = async (file: ImportFile) => {
    try {
      
      setImportPreview(null);
      setImportMessage('');
      setNotice('');
      const parsed = parseBackup(await readFileText(file));
      
      const prepared = prepareBackupImport(parsed);
      const raw=prepared.struktur;
      const obj=(v:unknown)=>!!v&&typeof v==='object'&&!Array.isArray(v);

      const validDate=(v:string)=>typeof v==='string'&&
        /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(v)&&
        new Date(v).toISOString().slice(0,10)===v;

      const names=(v:{id:string;name:string}[])=>Array.isArray(v)&&
        v.every(x=>typeof x.id==='string'&&x.id&&typeof x.name==='string')&&
        new Set(v.map(x=>x.id)).size===v.length;

      if(!raw||!(Array.isArray(raw.kategorien)||'oberordner' in raw))
        throw Error();

      const restored=normalizeStructure(raw);

      if(!names(restored.kategorien)||!names(restored.bereiche)||
         !names(restored.tracker)||
         restored.kategorien.some(c=>!Array.isArray(c.bereichIds)))
        throw Error();

      for(const el of [...restored.kategorien,...restored.bereiche,...restored.tracker]){
 for(const field of [el.icon,el.info,el.iconColor])if(field!=null&&typeof field!=='string')throw Error()
 }
 if(restored.routineTemplates!==undefined&&(!Array.isArray(restored.routineTemplates)||restored.routineTemplates.some(x=>!x||typeof x.name!=='string'||!x.name.trim()||!validPlan(x.plan))))throw Error()
 for(const t of restored.tracker){
 if(!validRepeat(t.repeat))throw Error()
 if(t.trackerTyp==='routine'&&(!t.routine||!validPlan(t.routine)))throw Error()
        if(t.metrics!=null&&!names(t.metrics))throw Error();

        if(t.optionen!=null&&(!Array.isArray(t.optionen)||
           t.optionen.some(o=>typeof o!=='string')))throw Error();

        if(t.archive){
          if(!validDate(t.archive.date))throw Error();
          t.aktiv=false;
        }
      }

      const seen=new Set<string>();

      for(const d of prepared.tage){
        if(!validDate(d.datum)||seen.has(d.datum)||
           !obj(d.messwerte)||!obj(d.ereignisse))throw Error();

        for(const [k,v] of Object.entries(d.messwerte))if(k.endsWith('::routine')&&!readSession(v))throw Error()
 seen.add(d.datum);
        d.notizen??='';

        if(typeof d.notizen!=='string'||(d.kategorieNotizen!=null&&
          (!obj(d.kategorieNotizen)||Object.values(d.kategorieNotizen)
            .some(v=>typeof v!=='string'))))throw Error();
      }

      const unique = [
        ...new Map(
          prepared.tage
            .filter((item) => item && item.datum)
            .map((item) => [item.datum, item]),
        ).values(),
      ];

      const conflictTage = unique
        .filter((item) => days.some((existing) => existing.datum === item.datum))
        .map((item) => item.datum);

      const neueTage = unique
        .filter((item) => !conflictTage.includes(item.datum))
        .map((item) => item.datum);

      setImportDecisions(
        Object.fromEntries(conflictTage.map((date) => [date, 'behalten'])),
      );

      setImportPreview({
        tage: unique,
        struktur: restored,
        konfliktTage: conflictTage,
        neueTage,
      });

      setImportMessage('');
    } catch {
      setImportMessage(
        'Import abgebrochen. Prüfe Dateiformat, Struktur und doppelte Tagesdaten.',
      );
    }
  };

  const freshImport=!!importPreview&&days.length===0&&
    JSON.stringify(structure)===JSON.stringify(normalizeStructure(null));

  function combineBackup(incoming:Struktur){
    if(freshImport)return incoming;

    const add=clone(incoming);

    const assignedAreas=new Set(structure.kategorien.flatMap(c=>c.bereichIds));
    const assignedTrackers=new Set(structure.bereiche.flatMap(a=>a.trackerIds));

    for(const c of add.kategorien){
      c.bereichIds=c.bereichIds.filter(id=>!assignedAreas.has(id));
    }

    for(const a of add.bereiche){
      a.trackerIds=a.trackerIds.filter(id=>!assignedTrackers.has(id));
    }

    const result=mergeStructure(structure,add);
    const saved=[...(structure.routineTemplates??[])]
    for(const entry of add.routineTemplates??[]){
      if(saved.some(v=>JSON.stringify(v.plan)===JSON.stringify(entry.plan)))continue
      let name=entry.name, i=2
      while(saved.some(v=>v.name===name))name=entry.name+' ('+(i++)+')'
      saved.push({...entry,name})
    }
    if(saved.length)result.routineTemplates=saved

    for(const t of result.tracker){
      const other=add.tracker.find(x=>x.id===t.id);
      if(!other)continue;

      const fields=(other.metrics??[]).filter(m=>!t.metrics?.some(f=>f.id===m.id));

      if(fields.length)t.metrics=[...(t.metrics??[]),...fields];

      if(other.optionen?.length){
        t.optionen=Array.from(new Set([...(t.optionen??[]),...other.optionen]));
      }

      if(!t.notePlus&&other.notePlus)t.notePlus=other.notePlus;
    }

    return result;
  }

  const executeImport = () => {
    if (
      !importPreview ||
      !importPreview.struktur ||
      !browserDialogs.confirm(
        'Möchtest du die angezeigten Daten wirklich importieren?',
      )
    ) {
      return;
    }

    const importStructure = combineBackup(importPreview.struktur);

    setStructure(importStructure); setDays((current) => { const result = [...current]; importPreview.tage.forEach((incoming) => { const index = result.findIndex((item) => item.datum === incoming.datum); if (index < 0) result.push(incoming); else if (importDecisions[incoming.datum] === 'uebernehmen') result[index] = incoming; else if (importDecisions[incoming.datum] === 'zusammenfuehren') result[index] = mergeRecords(result[index], incoming); }); return result; }); setBackupInfo((current) => ({ ...current, letzterImport: new Date().toISOString() })); setImportPreview(null); setImportMessage('Import erfolgreich abgeschlossen.'); showSuccess('Daten wurden erfolgreich importiert.'); };

  if (!ready) return <main className="app-main"><section className="module"><div className="skeleton" /></section></main>;

  const day = new Date(selectedDate + 'T12:00:00');
  const week = Array.from({length:7}, (_,i) => {
    const d = new Date(day);
    d.setDate(day.getDate() - (day.getDay()+6)%7 + i);
    return d.toLocaleDateString('sv-SE');
  });
  const title = navigation.find(item => item.id === page)?.label;
  const dated = ['heute','sport','ernaehrung'].includes(page);
  const today = <section className="module module--intro" id={page}><DayForm
 legacyCategory={sorted(structure.kategorien).find(c=>c.aktiv&&purpose(c)==='heute')?.id}
 key={page+selectedDate} structure={{
  ...structure,
  kategorien: structure.kategorien.filter(
    (category) =>
      purpose(category)===page,
  ),
}} date={selectedDate} days={days} onField={saveField} updateDay={updateDay} success={success} /></section>;
  const settings = <><SectionHeader eyebrow="Verwaltung" title="Einstellungen" description="Verwalte Kategorien, Bereiche und Tracker. Sichere deine lokalen Daten." icon={Settings} /><div className="settings-intro"><CircleHelp size={16} /><span>Tracker werden direkt ihren Bereichen zugeordnet. Diätmodus und externe Anbindungen sind für spätere Funktionen vorbereitet.</span></div><div className="verwaltung-aktionen"><button className="button button--primary" type="button" onClick={() => openCreate('kategorie')}><Plus size={15} />Neue Kategorie</button><button className="button" type="button" onClick={() => openCreate('bereich')}><Plus size={15} />Neuer Bereich</button><button className="button" type="button" onClick={() => openCreate('tracker')}><Plus size={15} />Neuer Tracker</button></div><div className="verwaltungsliste">{[...flattenedItems, ...trackerItems].map((item) => <AdminItem
  item={item}
  structure={structure}
  toggleStatus={toggleStatus}
  openEditTracker={openEditTracker}
  openEditStructureItem={openEditStructureItem}
  openRename={openRename}
  setDeleteTarget={(item:typeof deleteTarget)=>{
 if(item?.type==='tracker'){
  const t=structure.tracker.find(v=>v.id===item.id);
  if(t)archiveTracker(t);
 }else if(item)archiveGroup(item.type,item.id,item.name);
}}
  cycleCategoryIcon={cycleCategoryIcon}
  moveCategory={moveCategory}
  openMoveArea={openMoveArea}
/>)}</div><section className="backup-panel"><div className="backup-panel__heading"><div><p className="module__eyebrow">Datensicherung</p><h3 className="backup-panel__title">Lokale Daten verwalten · 1.3.7</h3></div><FileJson size={22} /></div><p className="backup-warning">Die Daten werden nur auf diesem Gerät und in diesem Browser gespeichert. Regelmäßige JSON-Exporte werden empfohlen.</p><div className="backup-stats"><span><strong>{days.length}</strong> gespeicherte Tage</span><span>Letzte Sicherung: <strong>{formatDateTime(backupInfo.letzteSicherung)}</strong></span><span>Letzter Import: <strong>{formatDateTime(backupInfo.letzterImport)}</strong></span></div><div className="backup-actions"><button className="button button--primary" type="button" onClick={exportData}><Download size={15} />Daten als JSON exportieren</button><JsonFilePicker onFile={(file) => void prepareImport(file)} /></div>{notice&&<p role="status" style={{overflowWrap:'anywhere'}}>{notice}</p>}{importMessage ? <p className="save-success" role="status"><Check size={14} />{importMessage}</p> : null}{importPreview ? <div className="import-preview"><h3>Importvorschau</h3>
<p>{freshImport?'Die Struktur der Sicherung wird übernommen.':
'Lokale Tracker, Zuordnungen und Archivstatus bleiben erhalten. Fehlende Tracker, Messfelder und Auswahloptionen werden ergänzt.'}</p>
<p>Tage außerhalb der Datei bleiben unverändert. Bei Überschneidungen ist „Behalten“ vorausgewählt.</p><p>{importPreview.neueTage.length} neue Datensätze · {importPreview.konfliktTage.length} bereits vorhanden</p>{importPreview.konfliktTage.map((date) => <label className="import-conflict" key={date}><span>{formatDate(date)}</span><select value={importDecisions[date]} onChange={(event) => setImportDecisions((current) => ({ ...current, [date]: event.target.value as ImportKonflikt }))}><option value="behalten">Vorhandenen Eintrag behalten</option><option value="uebernehmen">Importierten Eintrag übernehmen</option><option value="zusammenfuehren">Datensätze zusammenführen</option></select></label>)}<div className="modal__actions"><button className="button button--quiet" type="button" onClick={() => setImportPreview(null)}>Import abbrechen</button><button className="button button--primary" type="button" onClick={executeImport}><Check size={14} />Import durchführen</button></div></div> : null}</section></>;


  return <div className="app-shell" data-page={page}>
    <HollowScene page={page} />
    <header className="hero">
      <a href="#/" className="brand" onClick={e=>{e.preventDefault();setSelectedDate(localDate());go('heute')}}>
        <img src={import.meta.env.BASE_URL+'icon-192.png'} alt=""/> Hollow<span>Track</span>
      </a>
      <h1>{page==='heute' && selectedDate!==localDate() ? 'Tagesansicht' : title}</h1>
      {dated && <label className="night-date">{day.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}
        <CalendarDays size={14}/><input aria-label="Datum des Tages" type="date" value={selectedDate} onChange={e=>e.target.value && setSelectedDate(e.target.value)}/>
      </label>}
    </header>
    <nav className="dock" aria-label="Hauptnavigation">
      {['heute','sport','ernaehrung','statistik','verlauf','einstellungen'].map(key=>{
        const {id,label,icon:Icon}=navigation.find(item=>item.id===key)!;
        return <a key={id} aria-label={label} href={'#'+pathForPage(id)} aria-current={page===id?'page':undefined}
          className={id==='einstellungen'?'gear':''} onClick={event=>{event.preventDefault();setSettingsView('root');go(id);window.scrollTo({top:0,behavior:'instant'})}}>
          <Icon size={20}/><span>{label}</span>
        </a>
      })}
    </nav>
    {dated && <div className="night-week">{week.map((date,i)=>
      <button key={date} aria-pressed={selectedDate===date} onClick={()=>setSelectedDate(date)}>
        {['Mo','Di','Mi','Do','Fr','Sa','So'][i]}<b>{Number(date.slice(-2))}</b>
      </button>)}</div>}
    {failed && <div role="alert" className="save-error">Speichern fehlgeschlagen. App offen lassen und Daten exportieren.</div>}<main className="app-main">{page === 'heute' ? today : null}{page === 'tracker' ? <section className="module module--wide"><div className="module__heading"><div><p className="module__eyebrow">Deine Architektur</p><h1 className="module__title">Tracker</h1></div><p className="module__status">{counts.categories} Kategorien · {counts.areas} Bereiche · {counts.trackers} Tracker</p></div><p className="module__description">Kategorien und Bereiche dienen der Übersicht. Tracker sind direkt ihren Bereichen zugeordnet.</p><div className="tracker-view"><TreeView structure={structure} /></div></section> : null}{page === 'verlauf' ? <section className="module module--wide"><SectionHeader title="Verlauf" description="Gespeicherte Tage, neuester Tag zuerst. Tippe auf einen Tag für den vollständigen Eintrag." icon={History} />{sortedDays.length ? <div className="history-list">{sortedDays.map((record) => <button className="history-card" type="button" key={record.id} onClick={() => setDetailRecord(record)}><span className="history-card__date">{formatDate(record.datum)}</span><strong>{summaryFor(record, structure)}</strong><Status day={record} /><span className="history-card__hint">Vollständigen Tag öffnen</span></button>)}</div> : <EmptyState text="Noch keine Verlaufsdaten vorhanden." icon={Clock3} />}</section> : null}{page === 'statistik' ? (
          <section className="module module--wide">
            <SectionHeader
              eyebrow="Auswertung"
              title="Statistik"
              description="Entwicklungen und Muster deiner Tagebucheinträge nach Kategorien und Trackern."
              icon={BarChart3}
            />

            <Insights structure={structure} days={days}/>
            <StatisticsView
              structure={structure}
              days={days}
            />
          </section>
        ) : page === 'sport' ? (
  <section className="module">
    <SectionHeader
      eyebrow="Training"
      title="Sport"
      description="Trainingsart, Trainingsstufe und deine Übungs-Tracker erfassen."
      icon={Dumbbell}
    />
    <SportView updateDay={updateDay} save={saveField} key={selectedDate} days={days}
  structure={structure}
  date={selectedDate}
  initialValues={(() => {
                const currentValues = Object.fromEntries(
                  Object.entries(
                    days.find((item) => item.datum === selectedDate)?.messwerte ?? {},
                  ).filter(
                    (entry): entry is [string, string | number] =>
                      typeof entry[1] === 'string' ||
                      typeof entry[1] === 'number',
                  ),
                );

                const previousWeights: Record<string, string | number> = {};

                [...days]
                  .filter((item) => item.datum < selectedDate)
                  .sort((first, second) =>
                    second.datum.localeCompare(first.datum),
                  )
                  .forEach((item) => {
                    Object.entries(item.messwerte ?? {}).forEach(
                      ([key, value]) => {
                        if (
                          key.endsWith('::gewicht') &&
                          previousWeights[key] === undefined &&
                          (typeof value === 'string' ||
                            typeof value === 'number')
                        ) {
                          previousWeights[key] = value;
                        }
                      },
                    );
                  });

                return {
                  ...previousWeights,
                  ...currentValues,
                };
              })()}
              previousValues={(() => {
                const result: Record<string, string | number> = {};
                const handledTrackerIds = new Set<string>();

                [...days]
                  .filter((item) => item.datum < selectedDate)
                  .sort((first, second) =>
                    second.datum.localeCompare(first.datum),
                  )
                  .forEach((item) => {
                    const messwerte = item.messwerte ?? {};
                    const keys = Object.keys(messwerte);

                    keys.forEach((key) => {
                      const match = key.match(
                        /^(.*)::(?:gewicht|satz-\d+)$/,
                      );

                      const trackerId = match?.[1];

                      if (!trackerId || handledTrackerIds.has(trackerId)) {
                        return;
                      }

                      const hasTrainingValue =
                        keys.some((candidate) =>
                          candidate.startsWith(`${trackerId}::satz-`),
                        ) ||
                        Object.prototype.hasOwnProperty.call(
                          messwerte,
                          trackerId,
                        );

                      if (!hasTrainingValue) {
                        return;
                      }

                      Object.entries(messwerte).forEach(
                        ([candidate, value]) => {
                          if (
                            (candidate === trackerId ||
                              candidate.startsWith(`${trackerId}::`)) &&
                            (typeof value === 'string' ||
                              typeof value === 'number')
                          ) {
                            result[candidate] = value;
                          }
                        },
                      );

                      handledTrackerIds.add(trackerId);
                    });
                  });

                return result;
              })()}

                previousStagnationCounts={(() => {
        const histories = new Map<
          string,
          { value: number; weight: number | undefined }[]
        >();

        [...days]
          .filter((item) => item.datum < selectedDate)
          .sort((first, second) =>
            second.datum.localeCompare(first.datum),
          )
          .forEach((item) => {
            const messwerte = item.messwerte ?? {};

            Object.entries(messwerte).forEach(([key, value]) => {
              if (!/::satz-\d+$/.test(key)) return;

              const numeric = Number(value);
              if (!Number.isFinite(numeric)) return;

              const trackerId = key.replace(/::satz-\d+$/, "");
              const rawWeight = messwerte[`${trackerId}::gewicht`];
              const parsedWeight = Number(rawWeight);
              const weight =
                rawWeight !== undefined &&
                rawWeight !== "" &&
                Number.isFinite(parsedWeight)
                  ? parsedWeight
                  : undefined;

              const history = histories.get(key) ?? [];
              history.push({ value: numeric, weight });
              histories.set(key, history);
            });
          });

        const result: Record<string, number> = {};

        histories.forEach((history, key) => {
          let stagnationCount = 0;

          for (let index = 1; index < history.length; index += 1) {
            if (history[index].weight !== history[index - 1].weight) break;
            if (history[index].value !== history[index - 1].value) break;
            stagnationCount += 1;
          }

          result[key] = stagnationCount;
        });

        return result;
      })()}
      initialLevel={(() => {
    const savedLevel = days.find(
      (item) => item.datum === selectedDate,
    )?.ereignisse['sport-trainingsstufe'];

    return savedLevel === '1' ||
      savedLevel === '2' ||
      savedLevel === '3'
      ? (Number(savedLevel) as 1 | 2 | 3)
      : 2;
  })()}
  initialTrainingsart={String(

    days.find((item) => item.datum === selectedDate)?.ereignisse?.[

      'sport-trainingsart'

    ] ?? '',

  )}

  onSave={saveSport}
/>
  </section>
) : page === 'ernaehrung' ? (today) : page === 'einstellungen' ? <section className="module module--wide">{settingsView === 'root' ? <><SectionHeader eyebrow="Einstellungen" title="Einstellungen" description="Allgemeine Einstellungen und Verwaltung von HollowTrack." icon={Settings} /><div className="settings-overview__actions">


<button className="button" onClick={()=>go('tracker')}>Tracker anzeigen</button>
<button className="button" onClick={()=>go('ernaehrung')}>Ernährung öffnen</button>
<button className="button button--primary settings-overview__button" type="button" onClick={() => setSettingsView('today')}>Heute einstellen</button><button className="button settings-overview__button" type="button" onClick={() => setSettingsView('sport')}>Sport-Einstellungen</button><button className="button settings-overview__button" type="button" onClick={() => setSettingsView('ernaehrung')}>Ernährungseinstellungen</button><button className="button settings-overview__button"
 onClick={()=>setSettingsView('archiv')}>Archiv</button></div><div className="settings-root-backup">{settings}</div></> : <><div className="verwaltung-aktionen"><button className="button" type="button" onClick={() => setSettingsView('root')}>← Zurück zu Einstellungen</button></div><div className="settings-today-content">{settingsView === 'sport' && 
  <><LevelSettings value={structure.levels}
    save={levels=>setStructure(old=>({...old,levels}))}/>
    <TimerSettings/></>}{settingsView==='archiv'?<Archive structure={structure} days={days} setStructure={setStructure} setDays={setDays}/>:<TodaySettingsTree
  categoryPurpose={settingsView === 'today' ? 'heute' : settingsView}
                  structure={structure}
  onEditCategory={(category) =>
              openEditStructureItem({
                ...category,
                type: 'kategorie',
              })
            }
  onCycleCategoryIcon={(category) => cycleCategoryIcon(category.id)}
  onMoveCategory={(category, direction, visibleIds) => moveCategory(category.id, direction, visibleIds)
  }
  onToggleCategory={(category) =>
    toggleStatus('kategorie', category.id)
  }

  onDeleteCategory={c=>archiveGroup('kategorie',c.id,c.name)}
  onEditArea={(area) => {
    setModalName(area.name);
    setModal({ mode: 'rename', type: 'bereich', id: area.id });
  }}
  onMoveArea={(area) => openMoveArea(area.id)}
                onSortArea={(category, area, direction) =>
                  setStructure((current) => {
                    const next = clone(current);
                    const targetCategory = next.kategorien.find(
                      (item) => item.id === category.id,
                    );

                    if (!targetCategory) return current;

                    const orderedIds = [...targetCategory.bereichIds].sort(
                      (firstId, secondId) => {
                        const first = next.bereiche.find(
                          (item) => item.id === firstId,
                        );
                        const second = next.bereiche.find(
                          (item) => item.id === secondId,
                        );

                        return (
                          (first?.position ?? 0) -
                          (second?.position ?? 0)
                        );
                      },
                    );

                    const currentIndex = orderedIds.indexOf(area.id);
                    const targetIndex = currentIndex + direction;

                    if (
                      currentIndex < 0 ||
                      targetIndex < 0 ||
                      targetIndex >= orderedIds.length
                    ) {
                      return current;
                    }

                    [
                      orderedIds[currentIndex],
                      orderedIds[targetIndex],
                    ] = [
                      orderedIds[targetIndex],
                      orderedIds[currentIndex],
                    ];

                    targetCategory.bereichIds = orderedIds;

                    orderedIds.forEach((areaId, position) => {
                      const targetArea = next.bereiche.find(
                        (item) => item.id === areaId,
                      );

                      if (targetArea) targetArea.position = position;
                    });

                    return next;
                  })
                }
  onToggleArea={(area) => toggleStatus('bereich', area.id)}

  onDeleteArea={a=>archiveGroup('bereich',a.id,a.name)}
  onEditTracker={openEditTracker}
                onSortTracker={(area, tracker, direction) =>
                  setStructure((current) => {
                    const next = clone(current);

                    const trackerIds = new Set(area.trackerIds);

                    const orderedTrackers = next.tracker
                      .filter((item) => trackerIds.has(item.id))
                      .sort(
                        (first, second) =>
                          first.position - second.position,
                      );

                    const currentIndex = orderedTrackers.findIndex(
                      (item) => item.id === tracker.id,
                    );
                    const targetIndex = currentIndex + direction;

                    if (
                      currentIndex < 0 ||
                      targetIndex < 0 ||
                      targetIndex >= orderedTrackers.length
                    ) {
                      return current;
                    }

                    [
                      orderedTrackers[currentIndex],
                      orderedTrackers[targetIndex],
                    ] = [
                      orderedTrackers[targetIndex],
                      orderedTrackers[currentIndex],
                    ];

                    orderedTrackers.forEach((item, position) => {
                      item.position = position;
                    });

                    return next;
                  })
                }
  onToggleTracker={(tracker) =>
    toggleStatus('tracker', tracker.id)
  }
  onDeleteTracker={archiveTracker}
  onCreateCategory={() => openCreate('kategorie')}
  onCreateArea={(category) => {
    setDraft({});setCostRows([]);setTrackerTyp('standard');
    setModalName('');
    setParentId(category.id);
    setModal({ mode: 'create', type: 'bereich' });
  }}
  onCreateTracker={(area) => {
    setDraft({});setCostRows([]);setTrackerTyp('standard');
    setGewichtAktiv(false);setTrainingsgewicht('');
    setModalName('');
    setParentId(area.id);
    setInputType('Text');
    setDataType('Messwert');
    setErfassungsart('einzelwert');
    setModal({ mode: 'create', type: 'tracker' });
  }}
/>}</div></>}</section> : null}</main><footer className="app-footer"><p>HollowTrack · persönlich, lokal, übersichtlich</p></footer>{modal ? <Modal showPalette={showPalette}
    costEditor={<CostEditor rows={costRows} onChange={setCostRows}/>}
    draft={draft} setDraft={setDraft} modal={modal} structure={structure} name={modalName} parentId={parentId} inputType={inputType} dataType={dataType} trackerTyp={trackerTyp} erfassungsart={erfassungsart} gewichtAktiv={gewichtAktiv} trainingsgewicht={trainingsgewicht} selbsteinschaetzungAktiv={selbsteinschaetzungAktiv} selbsteinschaetzungName={selbsteinschaetzungName} setName={setModalName} setParentId={setParentId} setInputType={setInputType} setDataType={setDataType} setTrackerTyp={setTrackerTyp} setErfassungsart={setErfassungsart} setGewichtAktiv={setGewichtAktiv} setTrainingsgewicht={setTrainingsgewicht} setSelbsteinschaetzungAktiv={setSelbsteinschaetzungAktiv} setSelbsteinschaetzungName={setSelbsteinschaetzungName} onClose={() => {setPalette(false);setModal(null)}} onSubmit={submitModal} /> : null}{deleteTarget ? <DeleteModal name={deleteTarget.name} onClose={() => setDeleteTarget(null)} onConfirm={confirmDelete} /> : null}{detailRecord ? <DayDetail record={detailRecord} structure={structure} onClose={() => setDetailRecord(null)} onEdit={(section) => {
          selectHistoryDay(detailRecord);
          go(section);
        }} onDelete={() => deleteHistoryDay(detailRecord)} /> : null}</div>;
}

function App() { return <QueryClientProvider client={queryClient}><TooltipProvider><WebAppRouter home={Home} /><Toaster /></TooltipProvider></QueryClientProvider>; }
export default App;
