import { useState, useMemo, useEffect } from 'react';

const C = {
  bg:'#FAF7F2', surface:'#FFFFFF', surfaceAlt:'#F5F2ED', border:'#E8E3DB', borderMid:'#D4CEC5',
  navy:'#1A3A52', coral:'#D97757', coralLight:'#FEF0E8', coralBorder:'#F4C5A3',
  coralText:'#7A3614', coralLabel:'#A04A1F',
  green:'#2D6A4F', greenLight:'#D8F3DC',
  purple:'#534AB7', purpleLight:'#EDE9FB',
  red:'#991B1B', redLight:'#FECACA',
  blue:'#1E40AF', blueLight:'#DBEAFE',
  textPrimary:'#1A1A1A', textSecondary:'#6B6560', textTertiary:'#9B948D',
};

const INIT = [
  { id:'SPK-2025-001', tanggal:'2025-08-15', pekerjaan:'Maintenance ATM Region Jakarta Pusat', client:'PT Bank Mandiri Tbk', nilai:45000000, status_pekerjaan:'Selesai', tanggal_selesai:'2025-09-12', pic:'Budi Santoso',
    termin:[{id:'t1',no:1,deskripsi:'Pembayaran 100% setelah BAST',persen:100,nilai:45000000,tanggal_jadwal:'2025-09-25',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null}]},
  { id:'SPK-2025-002', tanggal:'2025-08-20', pekerjaan:'Instalasi Jaringan Cabang Bekasi', client:'PT Telkom Indonesia', nilai:78500000, status_pekerjaan:'Selesai', tanggal_selesai:'2025-09-25', pic:'Andi Wijaya',
    termin:[
      {id:'t1',no:1,deskripsi:'DP 30%',persen:30,nilai:23550000,tanggal_jadwal:'2025-08-30',tanggal_invoice:'2025-08-28',tanggal_faktur_pajak:'2025-08-30',tanggal_bayar:'2025-09-10',bukti_bayar:'TF_Mandiri_28082025.pdf'},
      {id:'t2',no:2,deskripsi:'Progress 40%',persen:40,nilai:31400000,tanggal_jadwal:'2025-09-15',tanggal_invoice:'2025-09-12',tanggal_faktur_pajak:'2025-09-14',tanggal_bayar:'2025-09-25',bukti_bayar:'TF_Mandiri_12092025.pdf'},
      {id:'t3',no:3,deskripsi:'Pelunasan setelah BAST',persen:30,nilai:23550000,tanggal_jadwal:'2025-10-05',tanggal_invoice:'2025-09-28',tanggal_faktur_pajak:'2025-09-30',tanggal_bayar:'2025-10-15',bukti_bayar:'TF_Mandiri_28092025.pdf'}]},
  { id:'SPK-2025-003', tanggal:'2025-09-01', pekerjaan:'Supply CCTV 24 Unit', client:'PT Pertamina (Persero)', nilai:120000000, status_pekerjaan:'Selesai', tanggal_selesai:'2025-10-05', pic:'Budi Santoso',
    termin:[
      {id:'t1',no:1,deskripsi:'DP 50% setelah PO',persen:50,nilai:60000000,tanggal_jadwal:'2025-09-15',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null},
      {id:'t2',no:2,deskripsi:'Pelunasan setelah BAST',persen:50,nilai:60000000,tanggal_jadwal:'2025-10-20',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null}]},
  { id:'SPK-2025-004', tanggal:'2025-09-10', pekerjaan:'Maintenance AC Server Room', client:'PT PLN (Persero)', nilai:32000000, status_pekerjaan:'Selesai', tanggal_selesai:'2025-09-30', pic:'Sri Mulyati',
    termin:[{id:'t1',no:1,deskripsi:'Pembayaran setelah BAST',persen:100,nilai:32000000,tanggal_jadwal:'2025-10-15',tanggal_invoice:'2025-10-02',tanggal_faktur_pajak:'2025-10-05',tanggal_bayar:'2025-10-25',bukti_bayar:'TF_BNI_02102025.pdf'}]},
  { id:'SPK-2025-005', tanggal:'2025-09-15', pekerjaan:'Renovasi Lobby Cabang Sudirman', client:'PT Bank Mandiri Tbk', nilai:250000000, status_pekerjaan:'On Progress', tanggal_selesai:null, pic:'Andi Wijaya',
    termin:[
      {id:'t1',no:1,deskripsi:'DP 20%',persen:20,nilai:50000000,tanggal_jadwal:'2025-09-25',tanggal_invoice:'2025-09-20',tanggal_faktur_pajak:'2025-09-22',tanggal_bayar:'2025-10-05',bukti_bayar:'TF_Mandiri_20092025.pdf'},
      {id:'t2',no:2,deskripsi:'Progress 40%',persen:40,nilai:100000000,tanggal_jadwal:'2025-11-15',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null},
      {id:'t3',no:3,deskripsi:'Progress 30%',persen:30,nilai:75000000,tanggal_jadwal:'2025-12-30',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null},
      {id:'t4',no:4,deskripsi:'Pelunasan 10% setelah BAST',persen:10,nilai:25000000,tanggal_jadwal:'2026-02-15',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null}]},
  { id:'SPK-2025-006', tanggal:'2025-09-22', pekerjaan:'Pengadaan Toner Printer 50 unit', client:'PT Telkom Indonesia', nilai:18750000, status_pekerjaan:'Selesai', tanggal_selesai:'2025-10-10', pic:'Sri Mulyati',
    termin:[{id:'t1',no:1,deskripsi:'Pembayaran 100%',persen:100,nilai:18750000,tanggal_jadwal:'2025-10-25',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null}]},
  { id:'SPK-2025-007', tanggal:'2025-10-01', pekerjaan:'Audit Keamanan Jaringan', client:'PT Pertamina (Persero)', nilai:95000000, status_pekerjaan:'Selesai', tanggal_selesai:'2025-10-28', pic:'Budi Santoso',
    termin:[
      {id:'t1',no:1,deskripsi:'DP 40%',persen:40,nilai:38000000,tanggal_jadwal:'2025-10-10',tanggal_invoice:'2025-10-08',tanggal_faktur_pajak:'2025-10-10',tanggal_bayar:'2025-10-22',bukti_bayar:'TF_BCA_08102025.pdf'},
      {id:'t2',no:2,deskripsi:'Pelunasan 60%',persen:60,nilai:57000000,tanggal_jadwal:'2025-11-10',tanggal_invoice:'2025-11-01',tanggal_faktur_pajak:'2025-11-03',tanggal_bayar:null,bukti_bayar:null}]},
  { id:'SPK-2025-008', tanggal:'2025-10-05', pekerjaan:'Instalasi Genset 250 KVA', client:'PT PLN (Persero)', nilai:185000000, status_pekerjaan:'Selesai', tanggal_selesai:'2025-11-15', pic:'Andi Wijaya',
    termin:[
      {id:'t1',no:1,deskripsi:'DP 30%',persen:30,nilai:55500000,tanggal_jadwal:'2025-10-15',tanggal_invoice:'2025-10-12',tanggal_faktur_pajak:'2025-10-14',tanggal_bayar:'2025-10-28',bukti_bayar:'TF_Mandiri_12102025.pdf'},
      {id:'t2',no:2,deskripsi:'Progress 50%',persen:50,nilai:92500000,tanggal_jadwal:'2025-11-05',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null},
      {id:'t3',no:3,deskripsi:'Pelunasan 20%',persen:20,nilai:37000000,tanggal_jadwal:'2025-11-25',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null}]},
  { id:'SPK-2025-009', tanggal:'2025-10-12', pekerjaan:'Maintenance UPS Data Center', client:'PT Bank Mandiri Tbk', nilai:42000000, status_pekerjaan:'Selesai', tanggal_selesai:'2025-11-08', pic:'Sri Mulyati',
    termin:[{id:'t1',no:1,deskripsi:'Pembayaran 100%',persen:100,nilai:42000000,tanggal_jadwal:'2025-11-20',tanggal_invoice:'2025-11-10',tanggal_faktur_pajak:'2025-11-12',tanggal_bayar:'2025-11-30',bukti_bayar:'TF_Mandiri_10112025.pdf'}]},
  { id:'SPK-2025-010', tanggal:'2025-10-20', pekerjaan:'Supply & Install Access Door', client:'PT Telkom Indonesia', nilai:56500000, status_pekerjaan:'Selesai', tanggal_selesai:'2025-11-18', pic:'Budi Santoso',
    termin:[
      {id:'t1',no:1,deskripsi:'DP 50%',persen:50,nilai:28250000,tanggal_jadwal:'2025-10-30',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null},
      {id:'t2',no:2,deskripsi:'Pelunasan 50%',persen:50,nilai:28250000,tanggal_jadwal:'2025-11-30',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null}]},
  { id:'SPK-2025-011', tanggal:'2025-11-01', pekerjaan:'Cleaning Service Q4', client:'PT Pertamina (Persero)', nilai:28000000, status_pekerjaan:'On Progress', tanggal_selesai:null, pic:'Sri Mulyati',
    termin:[
      {id:'t1',no:1,deskripsi:'Bulan November',persen:33.33,nilai:9333000,tanggal_jadwal:'2025-12-05',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null},
      {id:'t2',no:2,deskripsi:'Bulan Desember',persen:33.33,nilai:9333000,tanggal_jadwal:'2026-01-05',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null},
      {id:'t3',no:3,deskripsi:'Bulan Januari',persen:33.34,nilai:9334000,tanggal_jadwal:'2026-02-05',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null}]},
  { id:'SPK-2025-012', tanggal:'2025-11-10', pekerjaan:'Pengadaan Laptop 15 Unit', client:'PT PLN (Persero)', nilai:225000000, status_pekerjaan:'Selesai', tanggal_selesai:'2025-12-05', pic:'Andi Wijaya',
    termin:[
      {id:'t1',no:1,deskripsi:'DP 30% saat PO',persen:30,nilai:67500000,tanggal_jadwal:'2025-11-20',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null},
      {id:'t2',no:2,deskripsi:'Pelunasan 70% setelah BAST',persen:70,nilai:157500000,tanggal_jadwal:'2025-12-20',tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null}]},
];

const TODAY = new Date('2026-01-15');
const fmt  = n => 'Rp ' + Math.round(n).toLocaleString('id-ID');
const fmtS = n => n>=1e9?'Rp '+(n/1e9).toFixed(2)+'M':n>=1e6?'Rp '+(n/1e6).toFixed(1)+'jt':'Rp '+Math.round(n).toLocaleString('id-ID');
const fmtD = d => d ? new Date(d).toLocaleDateString('id-ID',{day:'2-digit',month:'short',year:'2-digit'}) : '-';
const daysSince = d => d ? Math.max(0,Math.floor((TODAY-new Date(d))/86400000)) : 0;

function spkStatus(spk) {
  if (spk.termin.every(t=>t.tanggal_bayar)) return 'lunas';
  if (spk.termin.some(t=>t.tanggal_invoice&&!t.tanggal_bayar)) return 'unpaid';
  if (spk.status_pekerjaan==='Selesai'&&spk.termin.some(t=>!t.tanggal_invoice)) return 'unbilled';
  return spk.status_pekerjaan==='On Progress'?'progress':'unbilled';
}

const ss = {
  inp: {width:'100%',padding:'8px 10px',fontSize:13,border:'1px solid #E8E3DB',borderRadius:8,background:'#F5F2ED',color:'#1A1A1A',outline:'none',boxSizing:'border-box'},
  lbl: {fontSize:11,fontWeight:600,color:'#6B6560',display:'block',marginBottom:4},
  card: {background:'#FFFFFF',border:'1px solid #E8E3DB',borderRadius:12,padding:'16px 20px',marginBottom:16},
  btnP: {background:'#1A3A52',color:'white',border:'none',borderRadius:8,padding:'9px 18px',fontSize:13,fontWeight:600,cursor:'pointer',display:'inline-flex',alignItems:'center',gap:6},
  btnC: {background:'#D97757',color:'white',border:'none',borderRadius:8,padding:'9px 18px',fontSize:13,fontWeight:600,cursor:'pointer',display:'inline-flex',alignItems:'center',gap:6},
  btnO: {background:'transparent',color:'#1A1A1A',border:'1px solid #D4CEC5',borderRadius:8,padding:'9px 18px',fontSize:13,fontWeight:500,cursor:'pointer',display:'inline-flex',alignItems:'center',gap:6},
  btnSm: v=>({background:v==='coral'?'#D97757':v==='outline'?'transparent':'#1A3A52',color:v==='outline'?'#1A1A1A':'white',border:v==='outline'?'1px solid #D4CEC5':'none',borderRadius:6,padding:'5px 10px',fontSize:11,fontWeight:600,cursor:'pointer'}),
  badge: type=>{const m={success:{bg:'#D8F3DC',c:'#2D6A4F'},warning:{bg:'#FEF0E8',c:'#A04A1F'},danger:{bg:'#FECACA',c:'#991B1B'},progress:{bg:'#DBEAFE',c:'#1E40AF'},neutral:{bg:'#F5F2ED',c:'#6B6560'},purple:{bg:'#EDE9FB',c:'#534AB7'}};const s=m[type]||m.neutral;return{display:'inline-block',padding:'2px 9px',borderRadius:10,fontSize:11,fontWeight:600,background:s.bg,color:s.c,whiteSpace:'nowrap'};},
};

function Modal({children,onClose}) {
  useEffect(()=>{const f=e=>e.key==='Escape'&&onClose();window.addEventListener('keydown',f);return()=>window.removeEventListener('keydown',f);},[onClose]);
  return (
    <div style={{position:'fixed',inset:0,background:'rgba(0,0,0,0.45)',zIndex:100,display:'flex',alignItems:'flex-start',justifyContent:'center',padding:'20px 16px',overflowY:'auto'}} onClick={e=>e.target===e.currentTarget&&onClose()}>
      <div style={{background:'#FFFFFF',borderRadius:16,padding:24,width:'100%',maxWidth:600,margin:'auto'}}>{children}</div>
    </div>
  );
}

function MHdr({id,title,sub,onClose}) {
  return (
    <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-start',marginBottom:16,gap:12}}>
      <div>
        {id&&<div style={{fontFamily:'monospace',fontSize:11,color:'#9B948D',marginBottom:2}}>{id}</div>}
        <div style={{fontSize:16,fontWeight:700,color:'#1A1A1A'}}>{title}</div>
        {sub&&<div style={{fontSize:12,color:'#6B6560',marginTop:2}}>{sub}</div>}
      </div>
      <button onClick={onClose} style={{width:28,height:28,borderRadius:6,border:'1px solid #E8E3DB',background:'#F5F2ED',cursor:'pointer',fontSize:14,color:'#6B6560',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0}}>x</button>
    </div>
  );
}

function MilestoneTrack({t}) {
  const stages=[{key:'tanggal_jadwal',label:'Jadwal'},{key:'tanggal_invoice',label:'Invoice'},{key:'tanggal_faktur_pajak',label:'Faktur'},{key:'tanggal_bayar',label:'Dibayar'}];
  const doneIdx=stages.reduce((last,s,i)=>t[s.key]?i:last,-1);
  return (
    <div style={{display:'flex',marginTop:8}}>
      {stages.map((s,i)=>{
        const done=i<=doneIdx,active=i===doneIdx+1;
        return (
          <div key={i} style={{flex:1,textAlign:'center',position:'relative'}}>
            {i>0&&<div style={{position:'absolute',top:8,left:0,right:'50%',height:2,background:done?'#2D6A4F':'#E8E3DB'}}/>}
            {i<3&&<div style={{position:'absolute',top:8,left:'50%',right:0,height:2,background:i<doneIdx?'#2D6A4F':'#E8E3DB'}}/>}
            <div style={{width:18,height:18,borderRadius:'50%',margin:'0 auto 4px',position:'relative',zIndex:1,display:'flex',alignItems:'center',justifyContent:'center',fontSize:9,fontWeight:700,background:done?'#2D6A4F':active?'#D97757':'#F5F2ED',border:'2px solid '+(done?'#2D6A4F':active?'#D97757':'#D4CEC5'),color:(done||active)?'white':'#9B948D'}}>
              {done?'+':active?'>':''}
            </div>
            <div style={{fontSize:9,color:'#9B948D',lineHeight:1.2}}>{s.label}</div>
            <div style={{fontSize:9,color:done?'#2D6A4F':'#9B948D',fontWeight:done?600:400}}>{fmtD(t[s.key])}</div>
          </div>
        );
      })}
    </div>
  );
}

function UpdateModal({spk,termin:t,onClose,onSave}) {
  const [inv,setInv]=useState(t.tanggal_invoice||'');
  const [fak,setFak]=useState(t.tanggal_faktur_pajak||'');
  const [bay,setBay]=useState(t.tanggal_bayar||'');
  const [bkt,setBkt]=useState(t.bukti_bayar||null);
  return (
    <Modal onClose={onClose}>
      <MHdr id={spk.id+' - Termin '+t.no+' dari '+spk.termin.length} title={t.deskripsi} sub={spk.pekerjaan} onClose={onClose}/>
      <div style={{background:'#F5F2ED',border:'1px solid #E8E3DB',borderRadius:8,padding:'10px 14px',marginBottom:14,display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:12}}>
        {[['Nilai',fmt(t.nilai)],['Persen',t.persen+'%'],['Jadwal',fmtD(t.tanggal_jadwal)]].map(([l,v])=>(<div key={l}><div style={{fontSize:10,color:'#9B948D'}}>{l}</div><div style={{fontSize:14,fontWeight:700}}>{v}</div></div>))}
      </div>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
        <div><label style={ss.lbl}>Tanggal Kirim Invoice</label><input type="date" style={ss.inp} value={inv} onChange={e=>setInv(e.target.value)}/></div>
        <div><label style={ss.lbl}>Tanggal Kirim Faktur Pajak</label><input type="date" style={ss.inp} value={fak} onChange={e=>setFak(e.target.value)}/></div>
      </div>
      <div style={{marginBottom:10}}><label style={ss.lbl}>Tanggal Pembayaran Diterima</label><input type="date" style={ss.inp} value={bay} onChange={e=>setBay(e.target.value)}/></div>
      <div style={{marginBottom:10}}>
        <label style={ss.lbl}>Upload Bukti Pembayaran</label>
        {bkt?(
          <div style={{display:'flex',alignItems:'center',gap:8,padding:'8px 12px',borderRadius:8,background:'#D8F3DC',border:'1px solid #2D6A4F'}}>
            <span style={{fontSize:12,color:'#2D6A4F',flex:1}}>{bkt}</span>
            <button onClick={()=>setBkt(null)} style={{border:'none',background:'none',cursor:'pointer',color:'#2D6A4F',fontSize:14}}>x</button>
          </div>
        ):(
          <label style={{display:'block',padding:14,borderRadius:8,border:'1.5px dashed #D4CEC5',textAlign:'center',cursor:'pointer',background:'#F5F2ED'}}>
            <div style={{fontSize:20,marginBottom:4}}>^</div>
            <div style={{fontSize:13,fontWeight:500,color:'#6B6560'}}>Klik untuk upload bukti transfer</div>
            <div style={{fontSize:11,color:'#9B948D',marginTop:2}}>PDF, JPG, PNG (max 5MB)</div>
            <input type="file" accept=".pdf,.jpg,.jpeg,.png" style={{display:'none'}} onChange={e=>e.target.files[0]&&setBkt(e.target.files[0].name)}/>
          </label>
        )}
      </div>
      {bay&&!bkt&&<div style={{background:'#FEF0E8',border:'1px solid #F4C5A3',borderRadius:8,padding:'10px 14px',marginBottom:12,fontSize:12,color:'#7A3614'}}>Disarankan upload bukti bayar untuk audit trail.</div>}
      <div style={{display:'flex',gap:8,marginTop:16}}>
        <button style={{...ss.btnO,flex:1,justifyContent:'center'}} onClick={onClose}>Batal</button>
        <button style={{...ss.btnP,flex:1,justifyContent:'center'}} onClick={()=>onSave({tanggal_invoice:inv||null,tanggal_faktur_pajak:fak||null,tanggal_bayar:bay||null,bukti_bayar:bkt})}>Simpan</button>
      </div>
    </Modal>
  );
}

function DetailModal({spk,onClose,onUpdate}) {
  return (
    <Modal onClose={onClose}>
      <MHdr id={spk.id+' - PIC: '+spk.pic} title={spk.pekerjaan} sub={spk.client+' - '+fmt(spk.nilai)} onClose={onClose}/>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:8,marginBottom:14}}>
        {[['Tanggal SPK',fmtD(spk.tanggal)],['Status',spk.status_pekerjaan],['Tgl Selesai',fmtD(spk.tanggal_selesai)]].map(([l,v])=>(
          <div key={l} style={{background:'#F5F2ED',border:'1px solid #E8E3DB',borderRadius:8,padding:'10px 14px'}}>
            <div style={{fontSize:10,color:'#9B948D',marginBottom:2}}>{l}</div>
            <div style={{fontSize:13,fontWeight:600}}>{v}</div>
          </div>
        ))}
      </div>
      <div style={{fontSize:11,fontWeight:600,color:'#6B6560',textTransform:'uppercase',letterSpacing:'0.04em',marginBottom:8}}>Jadwal & Status Pembayaran</div>
      {spk.termin.map(t=>{
        const overdue=spk.status_pekerjaan==='Selesai'&&!t.tanggal_invoice&&daysSince(t.tanggal_jadwal)>0;
        return (
          <div key={t.id} style={{background:'#F5F2ED',border:'1px solid #E8E3DB',borderRadius:10,padding:12,marginBottom:8}}>
            <div style={{display:'flex',alignItems:'center',gap:8,marginBottom:8}}>
              <div style={{width:22,height:22,borderRadius:'50%',background:'#1A3A52',color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:700,flexShrink:0}}>{t.no}</div>
              <div style={{flex:1}}>
                <span style={{fontSize:13,fontWeight:600}}>{t.deskripsi}</span>
                {overdue&&<span style={{...ss.badge('danger'),marginLeft:8,fontSize:10}}>{daysSince(t.tanggal_jadwal)}h overdue</span>}
              </div>
              <div style={{textAlign:'right'}}>
                <div style={{fontSize:13,fontWeight:700}}>{fmtS(t.nilai)}</div>
                <div style={{fontSize:10,color:'#9B948D'}}>{t.persen}%</div>
              </div>
            </div>
            <MilestoneTrack t={t}/>
            {t.bukti_bayar&&<div style={{marginTop:8,padding:'5px 8px',borderRadius:6,background:'#D8F3DC',fontSize:11,color:'#2D6A4F'}}>{t.bukti_bayar} (tersimpan)</div>}
            <div style={{marginTop:10,textAlign:'right'}}>
              <button style={ss.btnSm(t.tanggal_bayar?'outline':'primary')} onClick={()=>onUpdate(spk.id,t.id)}>{t.tanggal_bayar?'Edit':'+ Update Pembayaran'}</button>
            </div>
          </div>
        );
      })}
      <div style={{display:'flex',justifyContent:'flex-end',marginTop:8}}>
        <button style={ss.btnO} onClick={onClose}>Tutup</button>
      </div>
    </Modal>
  );
}

function AddModal({onClose,onAdd}) {
  const [step,setStep]=useState(1);
  const [form,setForm]=useState({id:'SPK-2026-0'+Math.floor(Math.random()*90+10),tanggal:'2026-01-15',pekerjaan:'',client:'',nilai:'',pic:'',status_pekerjaan:'On Progress'});
  const [termin,setTermin]=useState([{id:'t1',no:1,deskripsi:'DP',persen:30,nilai:0,tanggal_jadwal:''}]);
  const num=parseFloat(String(form.nilai).replace(/[^\d]/g,''))||0;
  const totalPct=termin.reduce((s,t)=>s+parseFloat(t.persen||0),0);
  const ok1=form.pekerjaan&&form.client&&form.nilai&&form.pic;
  const ok2=Math.abs(totalPct-100)<0.5&&termin.every(t=>t.deskripsi&&t.tanggal_jadwal);
  useEffect(()=>{setTermin(p=>p.map(t=>({...t,nilai:(num*parseFloat(t.persen||0))/100})));},[num]);
  const updT=(i,f,v)=>setTermin(p=>{const n=[...p];n[i]={...n[i],[f]:v};if(f==='persen')n[i].nilai=(num*parseFloat(v||0))/100;return n;});
  const addT=()=>{const n=termin.length+1;setTermin(p=>[...p,{id:'t'+n,no:n,deskripsi:'',persen:0,nilai:0,tanggal_jadwal:''}]);};
  const rmT=i=>{if(termin.length<=1)return;setTermin(p=>p.filter((_,j)=>j!==i).map((t,j)=>({...t,no:j+1,id:'t'+(j+1)})));};
  const preset=p=>{
    if(p==='lump')setTermin([{id:'t1',no:1,deskripsi:'Pembayaran 100% setelah BAST',persen:100,nilai:num,tanggal_jadwal:''}]);
    if(p==='3070')setTermin([{id:'t1',no:1,deskripsi:'DP 30%',persen:30,nilai:num*0.3,tanggal_jadwal:''},{id:'t2',no:2,deskripsi:'Pelunasan 70%',persen:70,nilai:num*0.7,tanggal_jadwal:''}]);
    if(p==='304030')setTermin([{id:'t1',no:1,deskripsi:'DP 30%',persen:30,nilai:num*0.3,tanggal_jadwal:''},{id:'t2',no:2,deskripsi:'Progress 40%',persen:40,nilai:num*0.4,tanggal_jadwal:''},{id:'t3',no:3,deskripsi:'Pelunasan 30%',persen:30,nilai:num*0.3,tanggal_jadwal:''}]);
  };
  const save=()=>onAdd({...form,nilai:num,tanggal_selesai:form.status_pekerjaan==='Selesai'?form.tanggal:null,
    termin:termin.map(t=>({...t,nilai:(num*parseFloat(t.persen))/100,tanggal_invoice:null,tanggal_faktur_pajak:null,tanggal_bayar:null,bukti_bayar:null}))});
  const F=({label,fid,...props})=>(<div><label style={ss.lbl}>{label}</label><input style={ss.inp} {...props} value={form[fid]} onChange={e=>setForm(f=>({...f,[fid]:e.target.value}))}/></div>);
  return (
    <Modal onClose={onClose}>
      <MHdr title="Tambah SPK Baru" sub={'Step '+step+' dari 2'} onClose={onClose}/>
      <div style={{height:4,background:'#F5F2ED',borderRadius:2,marginBottom:16,overflow:'hidden'}}><div style={{height:'100%',width:step===1?'50%':'100%',background:'#1A3A52',borderRadius:2,transition:'width 0.3s'}}/></div>
      {step===1&&(
        <div>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10}}>
            <F label="No SPK" fid="id"/>
            <F label="Tanggal SPK" fid="tanggal" type="date"/>
            <div style={{gridColumn:'span 2'}}><F label="Nama Pekerjaan" fid="pekerjaan" placeholder="cth: Maintenance ATM Region Jakarta"/></div>
            <F label="Client" fid="client" placeholder="cth: PT Bank Mandiri Tbk"/>
            <F label="Nilai SPK (Rp)" fid="nilai" type="number" placeholder="50000000"/>
            <F label="PIC" fid="pic" placeholder="Nama PIC"/>
            <div><label style={ss.lbl}>Status Pekerjaan</label><select style={ss.inp} value={form.status_pekerjaan} onChange={e=>setForm(f=>({...f,status_pekerjaan:e.target.value}))}><option>On Progress</option><option>Selesai</option></select></div>
          </div>
          <div style={{display:'flex',gap:8,marginTop:8}}>
            <button style={{...ss.btnO,flex:1,justifyContent:'center'}} onClick={onClose}>Batal</button>
            <button style={{...ss.btnP,flex:1,justifyContent:'center',opacity:ok1?1:0.5}} onClick={()=>ok1&&setStep(2)}>Lanjut ke Termin</button>
          </div>
        </div>
      )}
      {step===2&&(
        <div>
          <div style={{display:'flex',justifyContent:'space-between',background:'#F5F2ED',borderRadius:8,padding:'10px 14px',marginBottom:12}}>
            <div><div style={{fontSize:10,color:'#9B948D'}}>Nilai SPK</div><div style={{fontSize:16,fontWeight:700}}>{fmt(num)}</div></div>
            <div style={{textAlign:'right'}}><div style={{fontSize:10,color:'#9B948D'}}>Total Termin</div><div style={{fontSize:16,fontWeight:700,color:Math.abs(totalPct-100)<0.5?'#2D6A4F':'#D97757'}}>{totalPct.toFixed(1)}% / 100%</div></div>
          </div>
          <div style={{display:'flex',gap:6,flexWrap:'wrap',marginBottom:12}}>
            {[['lump','100% Lump Sum'],['3070','DP 30 + Lunas 70'],['304030','30 / 40 / 30']].map(([k,l])=>(
              <button key={k} onClick={()=>preset(k)} style={{padding:'5px 10px',fontSize:11,border:'1px solid #D4CEC5',borderRadius:6,background:'white',cursor:'pointer'}}>{l}</button>
            ))}
          </div>
          {termin.map((t,i)=>(
            <div key={t.id} style={{background:'#F5F2ED',border:'1px solid #E8E3DB',borderRadius:8,padding:10,marginBottom:8}}>
              <div style={{display:'flex',alignItems:'center',gap:8}}>
                <div style={{width:22,height:22,borderRadius:'50%',background:'#1A3A52',color:'white',display:'flex',alignItems:'center',justifyContent:'center',fontSize:11,fontWeight:700,flexShrink:0}}>{i+1}</div>
                <div style={{flex:1,display:'grid',gridTemplateColumns:'2fr 1fr 2fr',gap:6}}>
                  <div><div style={{fontSize:10,color:'#9B948D',marginBottom:2}}>Deskripsi</div><input style={{...ss.inp,padding:'5px 8px',fontSize:12}} placeholder="cth: DP 30%" value={t.deskripsi} onChange={e=>updT(i,'deskripsi',e.target.value)}/></div>
                  <div><div style={{fontSize:10,color:'#9B948D',marginBottom:2}}>Persen (%)</div><input type="number" style={{...ss.inp,padding:'5px 8px',fontSize:12}} value={t.persen} onChange={e=>updT(i,'persen',e.target.value)}/></div>
                  <div><div style={{fontSize:10,color:'#9B948D',marginBottom:2}}>Jadwal Invoice</div><input type="date" style={{...ss.inp,padding:'5px 8px',fontSize:12}} value={t.tanggal_jadwal} onChange={e=>updT(i,'tanggal_jadwal',e.target.value)}/></div>
                </div>
                <div style={{textAlign:'right',flexShrink:0}}>
                  <div style={{fontSize:10,color:'#9B948D'}}>Nilai</div>
                  <div style={{fontSize:12,fontWeight:600}}>{fmtS(t.nilai)}</div>
                  {termin.length>1&&<button onClick={()=>rmT(i)} style={{border:'none',background:'none',cursor:'pointer',color:'#D97757',fontSize:14,marginTop:2,display:'block'}}>x</button>}
                </div>
              </div>
            </div>
          ))}
          <button onClick={addT} style={{width:'100%',padding:8,marginBottom:10,border:'1.5px dashed #D4CEC5',borderRadius:8,background:'transparent',cursor:'pointer',fontSize:12,color:'#6B6560'}}>+ Tambah Termin</button>
          {Math.abs(totalPct-100)>=0.5&&<div style={{background:'#FEF0E8',border:'1px solid #F4C5A3',borderRadius:8,padding:'10px 14px',marginBottom:12,fontSize:12,color:'#7A3614'}}>Total persentase harus 100% (saat ini {totalPct.toFixed(1)}%)</div>}
          <div style={{display:'flex',gap:8}}>
            <button style={ss.btnO} onClick={()=>setStep(1)}>Kembali</button>
            <button style={{...ss.btnP,flex:1,justifyContent:'center',opacity:ok2?1:0.4,cursor:ok2?'pointer':'not-allowed'}} onClick={()=>ok2&&save()}>Simpan SPK</button>
          </div>
        </div>
      )}
    </Modal>
  );
}

export default function App() {
  const [data,setData]=useState(JSON.parse(JSON.stringify(INIT)));
  const [tab,setTab]=useState('dashboard');
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('all');
  const [detailId,setDetailId]=useState(null);
  const [updateKey,setUpdateKey]=useState(null);
  const [showAdd,setShowAdd]=useState(false);
  const [aiDone,setAiDone]=useState(false);
  const [aiLoad,setAiLoad]=useState(false);

  const stats=useMemo(()=>{
    const allT=data.flatMap(s=>s.termin);
    const ubT=data.flatMap(s=>s.status_pekerjaan==='Selesai'?s.termin.filter(t=>!t.tanggal_invoice):[]);
    const upT=allT.filter(t=>t.tanggal_invoice&&!t.tanggal_bayar);
    const pT=allT.filter(t=>t.tanggal_bayar);
    return{total:data.reduce((s,d)=>s+d.nilai,0),count:data.length,tCount:allT.length,
      ubVal:ubT.reduce((s,t)=>s+t.nilai,0),ubCnt:ubT.length,
      upVal:upT.reduce((s,t)=>s+t.nilai,0),upCnt:upT.length,
      pVal:pT.reduce((s,t)=>s+t.nilai,0),pCnt:pT.length};
  },[data]);

  const aiD=useMemo(()=>{
    const crit=[],aging=[];
    data.forEach(spk=>spk.termin.forEach(t=>{
      if(spk.status_pekerjaan==='Selesai'&&!t.tanggal_invoice&&daysSince(t.tanggal_jadwal)>30)crit.push({spk,t});
      if(t.tanggal_invoice&&!t.tanggal_bayar&&daysSince(t.tanggal_invoice)>30)aging.push({spk,t});
    }));
    return{crit,aging,cV:crit.reduce((s,x)=>s+x.t.nilai,0),aV:aging.reduce((s,x)=>s+x.t.nilai,0)};
  },[data]);

  const filtered=useMemo(()=>data.filter(s=>{
    const q=search.toLowerCase();
    if(q&&!s.id.toLowerCase().includes(q)&&!s.pekerjaan.toLowerCase().includes(q)&&!s.client.toLowerCase().includes(q))return false;
    const st=spkStatus(s);
    if(filter==='unbilled')return st==='unbilled';if(filter==='unpaid')return st==='unpaid';
    if(filter==='paid')return st==='lunas';if(filter==='progress')return st==='progress';
    return true;
  }),[data,search,filter]);

  const updateT=(spkId,tId,upd)=>{setData(p=>p.map(s=>s.id!==spkId?s:{...s,termin:s.termin.map(t=>t.id!==tId?t:{...t,...upd})}));setUpdateKey(null);setDetailId(spkId);};
  const addSPK=spk=>{setData(p=>[spk,...p]);setShowAdd(false);};
  const runAI=()=>{if(aiDone)return;setAiLoad(true);setTimeout(()=>{setAiLoad(false);setAiDone(true);},2000);};

  const dSPK=data.find(s=>s.id===detailId);
  const uSPK=updateKey?data.find(s=>s.id===updateKey.spkId):null;
  const uT=uSPK?uSPK.termin.find(t=>t.id===updateKey.terminId):null;

  const navBtn=(id,label)=>(
    <button style={{padding:'10px 18px',fontSize:13,fontWeight:tab===id?600:400,color:tab===id?'#1A1A1A':'#6B6560',border:'none',background:'transparent',cursor:'pointer',borderBottom:tab===id?'2px solid #1A3A52':'2px solid transparent',marginBottom:-1}} onClick={()=>setTab(id)}>
      {label}{id==='ai'&&aiD.crit.length>0&&<span style={{marginLeft:6,background:'#D97757',color:'white',fontSize:10,fontWeight:700,padding:'1px 6px',borderRadius:10}}>{aiD.crit.length}</span>}
    </button>
  );

  return (
    <div style={{minHeight:'100vh',background:'#FAF7F2',fontFamily:"'Plus Jakarta Sans','Segoe UI',Arial,sans-serif",color:'#1A1A1A'}}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');*{box-sizing:border-box}body{margin:0;background:#FAF7F2}@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}input:focus,select:focus{outline:2px solid #1A3A52;outline-offset:1px}`}</style>

      <div style={{background:'#FFFFFF',borderBottom:'1px solid #E8E3DB',padding:'12px 24px',display:'flex',alignItems:'center',justifyContent:'space-between',position:'sticky',top:0,zIndex:50}}>
        <div style={{display:'flex',alignItems:'center',gap:10}}>
          <div style={{width:36,height:36,borderRadius:8,background:'#1A3A52',display:'flex',alignItems:'center',justifyContent:'center',color:'white',fontWeight:700,fontSize:18,fontFamily:'Georgia,serif'}}>S</div>
          <div><div style={{fontSize:16,fontWeight:700,color:'#1A3A52'}}>SPKFlow</div><div style={{fontSize:11,color:'#9B948D',marginTop:-1}}>Vendor Operations OS</div></div>
        </div>
        <div style={{display:'flex',alignItems:'center',gap:8}}>
          <div style={{width:30,height:30,borderRadius:'50%',background:'#F4C5A3',display:'flex',alignItems:'center',justifyContent:'center',fontSize:12,fontWeight:700,color:'#7A3614'}}>G</div>
          <div><div style={{fontSize:13,fontWeight:600}}>Giovanni</div><div style={{fontSize:11,color:'#9B948D'}}>PT Mitra Solusi</div></div>
        </div>
      </div>

      <div style={{background:'#FFFFFF',borderBottom:'1px solid #E8E3DB',display:'flex',padding:'0 24px'}}>
        {navBtn('dashboard','Dashboard')}{navBtn('spk','Daftar SPK')}{navBtn('ai','AI Insights')}
      </div>

      <div style={{padding:24,maxWidth:1100,margin:'0 auto'}}>

        {tab==='dashboard'&&(
          <div>
            <div style={{background:'#FEF0E8',border:'1px solid #F4C5A3',borderRadius:12,padding:'16px 20px',marginBottom:16}}>
              <div style={{fontSize:11,fontWeight:700,color:'#A04A1F',textTransform:'uppercase',letterSpacing:'0.05em',marginBottom:4}}>Revenue at Risk</div>
              <div style={{fontSize:32,fontWeight:800,fontFamily:'Georgia,serif',color:'#7A3614'}}>{fmtS(stats.ubVal)}</div>
              <div style={{fontSize:13,color:'#6B6560',marginTop:4,marginBottom:12}}>{stats.ubCnt} termin pembayaran belum di-invoice.{aiD.crit.length>0?' '+aiD.crit.length+' sudah overdue.':''}</div>
              <button style={ss.btnC} onClick={()=>{setTab('ai');runAI();}}>Lihat AI Recommendations</button>
            </div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:12,marginBottom:16}}>
              {[['Sudah Lunas',stats.pVal,stats.pCnt+' termin','#2D6A4F'],['Belum Invoice',stats.ubVal,stats.ubCnt+' termin','#D97757'],['Invoice Belum Bayar',stats.upVal,stats.upCnt+' termin','#534AB7'],['Total Kontrak',stats.total,stats.count+' SPK','#1A3A52']].map(([l,v,s,col])=>(
                <div key={l} style={{background:'#FFFFFF',border:'1px solid #E8E3DB',borderRadius:12,padding:'14px 16px'}}>
                  <div style={{fontSize:11,color:'#6B6560',marginBottom:4}}>{l}</div>
                  <div style={{fontSize:22,fontWeight:700,fontFamily:'Georgia,serif',color:col}}>{fmtS(v)}</div>
                  <div style={{fontSize:11,color:'#9B948D',marginTop:2}}>{s}</div>
                </div>
              ))}
            </div>
            <div style={ss.card}>
              <div style={{display:'flex',justifyContent:'space-between',alignItems:'baseline',marginBottom:12}}>
                <div><div style={{fontSize:14,fontWeight:700}}>Recovered Revenue Tracker</div><div style={{fontSize:11,color:'#6B6560',marginTop:2}}>90 hari terakhir</div></div>
                <div style={{fontSize:20,fontWeight:700,fontFamily:'Georgia,serif',color:'#2D6A4F'}}>Rp 94,3jt</div>
              </div>
              {[['Unbilled SPK ditemukan & di-invoice','72%'],['Aging invoice di-collect','28%']].map(([l,w])=>(
                <div key={l} style={{marginBottom:10}}>
                  <div style={{fontSize:12,color:'#6B6560',marginBottom:4}}>{l}</div>
                  <div style={{height:6,background:'#F5F2ED',borderRadius:3,overflow:'hidden'}}><div style={{height:'100%',width:w,background:'#2D6A4F',borderRadius:3}}/></div>
                </div>
              ))}
            </div>
          </div>
        )}

        {tab==='spk'&&(
          <div>
            <div style={{display:'flex',gap:8,marginBottom:14,flexWrap:'wrap'}}>
              <div style={{flex:1,minWidth:160,position:'relative'}}>
                <span style={{position:'absolute',left:10,top:'50%',transform:'translateY(-50%)',color:'#9B948D',fontSize:14}}>&#9906;</span>
                <input style={{...ss.inp,paddingLeft:30}} placeholder="Cari SPK, pekerjaan, client..." value={search} onChange={e=>setSearch(e.target.value)}/>
              </div>
              <select style={{...ss.inp,width:'auto',minWidth:160}} value={filter} onChange={e=>setFilter(e.target.value)}>
                <option value="all">Semua Status</option>
                <option value="unbilled">Belum di-Invoice</option>
                <option value="unpaid">Belum Dibayar</option>
                <option value="paid">Sudah Lunas</option>
                <option value="progress">On Progress</option>
              </select>
              <button style={ss.btnP} onClick={()=>setShowAdd(true)}>+ SPK Baru</button>
            </div>
            <div style={{background:'#FFFFFF',border:'1px solid #E8E3DB',borderRadius:12,overflow:'hidden'}}>
              <div style={{overflowX:'auto'}}>
                <table style={{width:'100%',borderCollapse:'collapse',tableLayout:'fixed',minWidth:580}}>
                  <thead>
                    <tr>{[['No SPK',110],['Pekerjaan',220],['Client',140],['Nilai',90],['Termin',80],['Status',110]].map(([h,w])=>(<th key={h} style={{textAlign:'left',padding:'10px 12px',fontSize:10,fontWeight:600,color:'#6B6560',textTransform:'uppercase',letterSpacing:'0.04em',background:'#F5F2ED',borderBottom:'1px solid #E8E3DB',width:w}}>{h}</th>))}</tr>
                  </thead>
                  <tbody>
                    {filtered.length===0?<tr><td colSpan={6} style={{padding:32,textAlign:'center',color:'#9B948D',fontSize:13}}>Tidak ada SPK yang cocok.</td></tr>:
                    filtered.map(s=>{
                      const st=spkStatus(s);
                      const isCrit=st==='unbilled'&&s.tanggal_selesai&&daysSince(s.tanggal_selesai)>30;
                      const doneT=s.termin.filter(t=>t.tanggal_bayar).length;
                      const bt={lunas:'success',unpaid:'warning',unbilled:isCrit?'danger':'warning',progress:'progress'}[st];
                      const bl={lunas:'Lunas',unpaid:'Belum Bayar',unbilled:isCrit?'Overdue':'Belum Invoice',progress:'On Progress'}[st];
                      const td={padding:'10px 12px',borderBottom:'1px solid #E8E3DB',fontSize:13,color:'#1A1A1A',verticalAlign:'middle',background:isCrit?'#FFF8F3':'transparent'};
                      return (
                        <tr key={s.id} onClick={()=>setDetailId(s.id)} style={{cursor:'pointer'}}
                          onMouseEnter={e=>Array.from(e.currentTarget.cells).forEach(c=>c.style.background=isCrit?'#FEF0E8':'#F5F2ED')}
                          onMouseLeave={e=>Array.from(e.currentTarget.cells).forEach(c=>c.style.background=isCrit?'#FFF8F3':'transparent')}>
                          <td style={{...td,fontFamily:'monospace',fontSize:11,fontWeight:600,color:'#6B6560'}}>{isCrit&&<span style={{color:'#D97757',marginRight:5}}>&#9679;</span>}{s.id}</td>
                          <td style={{...td,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{s.pekerjaan}</td>
                          <td style={{...td,fontSize:11,color:'#6B6560',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{s.client}</td>
                          <td style={{...td,textAlign:'right',fontFamily:'monospace',fontSize:11,fontWeight:600}}>{fmtS(s.nilai)}</td>
                          <td style={{...td,textAlign:'center',fontSize:11}}>{doneT}/{s.termin.length}</td>
                          <td style={{...td,textAlign:'center'}}><span style={ss.badge(bt)}>{bl}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
            <div style={{fontSize:11,color:'#9B948D',marginTop:8,paddingLeft:4}}>Menampilkan {filtered.length} dari {data.length} SPK - Klik baris untuk detail</div>
          </div>
        )}

        {tab==='ai'&&(
          <div>
            <div style={{background:'#1A3A52',borderRadius:12,padding:'16px 20px',marginBottom:16}}>
              <div style={{fontSize:20,fontWeight:700,fontFamily:'Georgia,serif',color:'white',marginBottom:4}}>Revenue Recovery Engine</div>
              <div style={{fontSize:13,color:'rgba(255,255,255,0.75)',marginBottom:12}}>AI menganalisis seluruh SPK dan mengidentifikasi prioritas action.</div>
              {!aiDone&&!aiLoad&&<button style={{...ss.btnP,background:'white',color:'#1A3A52'}} onClick={runAI}>Run Analysis</button>}
              {aiLoad&&<div style={{color:'rgba(255,255,255,0.8)',fontSize:13,display:'flex',alignItems:'center',gap:8}}><span style={{display:'inline-block',animation:'spin 1s linear infinite'}}>&#8635;</span> Menganalisa...</div>}
              {aiDone&&<div style={{color:'rgba(255,255,255,0.8)',fontSize:13}}>Analisis selesai</div>}
            </div>
            {aiLoad&&[1,2,3].map(i=><div key={i} style={{height:100,borderRadius:10,marginBottom:10,background:'#F5F2ED'}}/>)}
            {aiDone&&(
              <div>
                {aiD.crit.length>0&&(
                  <div style={{background:'#FEF0E8',border:'1px solid #F4C5A3',borderRadius:12,padding:'14px 16px',marginBottom:12}}>
                    <span style={{display:'inline-block',background:'#D97757',color:'white',fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:4,marginBottom:8}}>URGENT</span>
                    <div style={{fontSize:15,fontWeight:700,color:'#7A3614',marginBottom:4}}>{aiD.crit.length} termin overdue jadwal invoice</div>
                    <div style={{fontSize:12,color:'#6B6560',marginBottom:10}}>Total {fmtS(aiD.cV)} berisiko piutang macet</div>
                    {aiD.crit.map(({spk,t})=>(
                      <div key={t.id} style={{background:'#FFFFFF',border:'1px solid #E8E3DB',borderRadius:8,padding:'10px 12px',display:'flex',alignItems:'center',gap:10,marginBottom:6}}>
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:11,fontFamily:'monospace',color:'#6B6560'}}>{spk.id} <span style={{background:'#FEF0E8',color:'#A04A1F',fontSize:10,padding:'1px 6px',borderRadius:10,fontFamily:'sans-serif'}}>{daysSince(t.tanggal_jadwal)}h overdue</span></div>
                          <div style={{fontSize:12,fontWeight:600,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',marginTop:2}}>{t.deskripsi} - {spk.pekerjaan}</div>
                          <div style={{fontSize:11,color:'#9B948D'}}>{spk.client}</div>
                        </div>
                        <div style={{textAlign:'right',flexShrink:0}}>
                          <div style={{fontSize:13,fontWeight:700,color:'#A04A1F'}}>{fmtS(t.nilai)}</div>
                          <button style={{...ss.btnSm('coral'),marginTop:4}} onClick={()=>setUpdateKey({spkId:spk.id,terminId:t.id})}>+ Invoice</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {aiD.aging.length>0&&(
                  <div style={{background:'#EDE9FB',border:'1px solid #C4B5F5',borderRadius:12,padding:'14px 16px',marginBottom:12}}>
                    <span style={{display:'inline-block',background:'#534AB7',color:'white',fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:4,marginBottom:8}}>NEEDS ATTENTION</span>
                    <div style={{fontSize:15,fontWeight:700,color:'#534AB7',marginBottom:4}}>{aiD.aging.length} invoice menunggu bayar lebih dari 30 hari</div>
                    <div style={{fontSize:12,color:'#6B6560',marginBottom:10}}>Total {fmtS(aiD.aV)}</div>
                    {aiD.aging.map(({spk,t})=>(
                      <div key={t.id} style={{background:'#FFFFFF',border:'1px solid #E8E3DB',borderRadius:8,padding:'10px 12px',display:'flex',alignItems:'center',gap:10,marginBottom:6}}>
                        <div style={{flex:1,minWidth:0}}>
                          <div style={{fontSize:11,fontFamily:'monospace',color:'#6B6560'}}>{spk.id} <span style={{background:'#EDE9FB',color:'#534AB7',fontSize:10,padding:'1px 6px',borderRadius:10,fontFamily:'sans-serif'}}>Invoice {daysSince(t.tanggal_invoice)}h lalu</span></div>
                          <div style={{fontSize:12,fontWeight:600,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',marginTop:2}}>{t.deskripsi} - {spk.pekerjaan}</div>
                          <div style={{fontSize:11,color:'#9B948D'}}>{spk.client}</div>
                        </div>
                        <div style={{textAlign:'right',flexShrink:0}}>
                          <div style={{fontSize:13,fontWeight:700,color:'#534AB7'}}>{fmtS(t.nilai)}</div>
                          <button style={{...ss.btnSm('outline'),marginTop:4}} onClick={()=>setUpdateKey({spkId:spk.id,terminId:t.id})}>Reminder</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <div style={ss.card}>
                  <span style={{display:'inline-block',background:'#1A3A52',color:'white',fontSize:10,fontWeight:700,padding:'2px 8px',borderRadius:4,marginBottom:8}}>INSIGHT</span>
                  <div style={{fontSize:14,fontWeight:700,marginBottom:4}}>PT Telkom Indonesia paling cepat bayar (rata-rata 18 hari)</div>
                  <div style={{fontSize:12,color:'#6B6560'}}>PT Pertamina rata-rata 38 hari setelah invoice dikirim</div>
                </div>
                <div style={{...ss.card,display:'flex',justifyContent:'space-between',alignItems:'center'}}>
                  <div><div style={{fontSize:11,color:'#9B948D'}}>Estimated recovery 30 hari</div><div style={{fontSize:22,fontWeight:700,fontFamily:'Georgia,serif',color:'#2D6A4F'}}>{fmtS(aiD.cV+aiD.aV*0.6)}</div></div>
                  <button style={ss.btnO}>Export Report</button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {dSPK&&<DetailModal spk={dSPK} onClose={()=>setDetailId(null)} onUpdate={(sId,tId)=>{setDetailId(null);setUpdateKey({spkId:sId,terminId:tId});}}/>}
      {updateKey&&uSPK&&uT&&<UpdateModal spk={uSPK} termin={uT} onClose={()=>setUpdateKey(null)} onSave={upd=>updateT(updateKey.spkId,updateKey.terminId,upd)}/>}
      {showAdd&&<AddModal onClose={()=>setShowAdd(false)} onAdd={addSPK}/>}
    </div>
  );
}
