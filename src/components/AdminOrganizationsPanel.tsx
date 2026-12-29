import React, { useState } from 'react';
import {
  Bell,
  Briefcase,
  Calendar,
  CheckCircle2,
  Flag,
  Flame,
  GraduationCap,
  Handshake,
  LifeBuoy,
  Plus,
  Settings,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react';
import {
  ACADEMY_CATEGORY_LABELS,
  DEFAULT_ACADEMY_STARTER_COURSES,
  FESTIVAL_SCOPE_LABELS,
  RECORD_TYPE_LABELS,
  SUPPORT_CATEGORY_LABELS,
} from '../data/organizationsPresets';
import {
  AcademyCategory,
  AcademyCourse,
  AmbassadorProfile,
  BrandPartnershipProposal,
  ChallengeEntry,
  Community,
  CreatorChallenge,
  CreatorCollaboration,
  CreatorFestival,
  CreatorRecord,
  FestivalScope,
  FestivalStatus,
  OrgNotification,
  OrgSettings,
  SupportTicket,
  SupportTicketStatus,
  UserProfile,
} from '../types';

type AdminOrgSubTab =
  | 'settings'
  | 'communities'
  | 'festivals'
  | 'ambassadors'
  | 'collaborations'
  | 'partnerships'
  | 'academy'
  | 'records'
  | 'challenges'
  | 'support';

interface AdminOrganizationsPanelProps {
  users: UserProfile[];
  orgSettings: OrgSettings;
  communities: Community[];
  festivals: CreatorFestival[];
  ambassadors: AmbassadorProfile[];
  collaborations: CreatorCollaboration[];
  brandPartnerships: BrandPartnershipProposal[];
  academyCourses: AcademyCourse[];
  creatorRecords: CreatorRecord[];
  challenges: CreatorChallenge[];
  challengeEntries: ChallengeEntry[];
  supportTickets: SupportTicket[];
  onSaveOrgSettings: (settings: OrgSettings) => Promise<void>;
  onSendOrgNotification: (payload: {
    userUid: string;
    orgKey: OrgNotification['orgKey'];
    title: string;
    body: string;
  }) => Promise<void>;
  onUpdateCommunity: (id: string, patch: Partial<Community>) => Promise<void>;
  onDeleteCommunity: (id: string) => Promise<void>;
  onSaveFestival: (festival: Omit<CreatorFestival, 'updatedAt'>) => Promise<void>;
  onDeleteFestival: (id: string) => Promise<void>;
  onSaveAmbassador: (amb: Omit<AmbassadorProfile, 'updatedAt'>) => Promise<void>;
  onDeleteCollaboration: (id: string) => Promise<void>;
  onUpdateBrandPartnership: (
    proposal: BrandPartnershipProposal,
    status: BrandPartnershipProposal['status'],
    adminNote: string
  ) => Promise<void>;
  onSaveAcademyCourse: (course: Omit<AcademyCourse, 'updatedAt'>) => Promise<void>;
  onDeleteAcademyCourse: (id: string) => Promise<void>;
  onReviewRecord: (record: CreatorRecord, status: 'verified' | 'rejected') => Promise<void>;
  onSaveChallenge: (challenge: Omit<CreatorChallenge, 'updatedAt'>) => Promise<void>;
  onDeleteChallenge: (id: string) => Promise<void>;
  onUpdateChallengeEntry: (entry: ChallengeEntry, patch: Partial<ChallengeEntry>) => Promise<void>;
  onUpdateSupportTicket: (
    ticket: SupportTicket,
    status: SupportTicketStatus,
    replyBody?: string
  ) => Promise<void>;
}

export const AdminOrganizationsPanel: React.FC<AdminOrganizationsPanelProps> = ({
  users,
  orgSettings,
  communities,
  festivals,
  ambassadors,
  collaborations,
  brandPartnerships,
  academyCourses,
  creatorRecords,
  challenges,
  challengeEntries,
  supportTickets,
  onSaveOrgSettings,
  onSendOrgNotification,
  onUpdateCommunity,
  onDeleteCommunity,
  onSaveFestival,
  onDeleteFestival,
  onSaveAmbassador,
  onDeleteCollaboration,
  onUpdateBrandPartnership,
  onSaveAcademyCourse,
  onDeleteAcademyCourse,
  onReviewRecord,
  onSaveChallenge,
  onDeleteChallenge,
  onUpdateChallengeEntry,
  onUpdateSupportTicket,
}) => {
  const [sub, setSub] = useState<AdminOrgSubTab>('settings');
  const [cfg, setCfg] = useState<OrgSettings>(orgSettings);
  const [busy, setBusy] = useState(false);

  // Notification sender
  const [notifUid, setNotifUid] = useState('');
  const [notifOrg, setNotifOrg] = useState<OrgNotification['orgKey']>('communities');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');

  // 14. Festival form
  const [festTitle, setFestTitle] = useState('');
  const [festScope, setFestScope] = useState<FestivalScope>('national');
  const [festTerr, setFestTerr] = useState('Côte d’Ivoire');
  const [festEdition, setFestEdition] = useState('Édition 2026');
  const [festLocation, setFestLocation] = useState('Abidjan');
  const [festStart, setFestStart] = useState('2026-12-28');
  const [festEnd, setFestEnd] = useState('2026-12-30');
  const [festDesc, setFestDesc] = useState('');
  const [festInvited, setFestInvited] = useState('');
  const [festComps, setFestComps] = useState('');
  const [festDists, setFestDists] = useState('');
  const [festStatus, setFestStatus] = useState<FestivalStatus>('upcoming');

  // 15. Ambassador form
  const [ambUid, setAmbUid] = useState('');
  const [ambTerr, setAmbTerr] = useState('Côte d’Ivoire');
  const [ambLevel, setAmbLevel] = useState<AmbassadorProfile['level']>('national');
  const [ambContract, setAmbContract] = useState('Contrat ambassadeur officiel — promotion éthique et événements.');
  const [ambMissionTitle, setAmbMissionTitle] = useState('');
  const [ambMissionReward, setAmbMissionReward] = useState('Trophée Ambassadeur');

  // 18. Academy course form
  const [crsTitle, setCrsTitle] = useState('');
  const [crsCat, setCrsCat] = useState<AcademyCategory>('publication');
  const [crsLevel, setCrsLevel] = useState<AcademyCourse['level']>('debutant');
  const [crsDur, setCrsDur] = useState('20');
  const [crsDesc, setCrsDesc] = useState('');
  const [crsVideo, setCrsVideo] = useState('');
  const [crsRes, setCrsRes] = useState('');
  const [crsCert, setCrsCert] = useState('Certificat Sonora Academy');
  const [crsLessons, setCrsLessons] = useState('');

  // 21. Challenge form
  const [chTitle, setChTitle] = useState('');
  const [chCat, setChCat] = useState('Musique & Création');
  const [chTerr, setChTerr] = useState('International');
  const [chSponsor, setChSponsor] = useState('');
  const [chStart, setChStart] = useState('2026-12-27');
  const [chEnd, setChEnd] = useState('2027-01-15');
  const [chReward, setChReward] = useState('Trophée Officiel + Mise en avant');
  const [chRules, setChRules] = useState('Contenu original adapté à tous publics, zéro triche ou faux votes.');
  const [chDesc, setChDesc] = useState('');
  const [chAllowVote, setChAllowVote] = useState(true);

  // 23. Support reply draft
  const [adminReplies, setAdminReplies] = useState<Record<string, string>>({});

  const tabs: { id: AdminOrgSubTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'settings', label: 'Paramètres & Notifs', icon: Settings },
    { id: 'communities', label: `Communautés (${communities.length})`, icon: Users },
    { id: 'festivals', label: `Festivals (${festivals.length})`, icon: Calendar },
    { id: 'ambassadors', label: `Ambassadeurs (${ambassadors.length})`, icon: Flag },
    { id: 'collaborations', label: `Collabs (${collaborations.length})`, icon: Handshake },
    { id: 'partnerships', label: `Marques (${brandPartnerships.length})`, icon: Briefcase },
    { id: 'academy', label: `Académie (${academyCourses.length})`, icon: GraduationCap },
    { id: 'records', label: `Records (${creatorRecords.filter((r) => r.status === 'pending_verification').length})`, icon: Flame },
    { id: 'challenges', label: `Défis (${challenges.length})`, icon: Trophy },
    { id: 'support', label: `Soutien (${supportTickets.filter((t) => t.status === 'open').length})`, icon: LifeBuoy },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5 bg-zinc-900/70 border border-zinc-800 p-1.5 rounded-xl">
        {tabs.map((t) => {
          const Icon = t.icon;
          const active = sub === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setSub(t.id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                active ? 'bg-[#1db954] text-black' : 'text-zinc-300 hover:bg-zinc-800'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* SETTINGS & NOTIFICATIONS */}
      {sub === 'settings' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
            <h3 className="text-sm font-bold text-white">Paramètres configurables des 12 organisations (sans code)</h3>
            <label className="flex items-center justify-between text-xs text-zinc-200">
              <span>Autoriser la création de communautés</span>
              <input
                type="checkbox"
                checked={cfg.communitiesAllowMemberCreation}
                onChange={(e) => setCfg({ ...cfg, communitiesAllowMemberCreation: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between text-xs text-zinc-200">
              <span>Modération requise pour les défis</span>
              <input
                type="checkbox"
                checked={cfg.challengesRequireModeration}
                onChange={(e) => setCfg({ ...cfg, challengesRequireModeration: e.target.checked })}
              />
            </label>
            <label className="flex items-center justify-between text-xs text-zinc-200">
              <span>Observatoire public agrégé actif</span>
              <input
                type="checkbox"
                checked={cfg.observatoryPublicEnabled}
                onChange={(e) => setCfg({ ...cfg, observatoryPublicEnabled: e.target.checked })}
              />
            </label>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-zinc-400">Budget min partenariat</span>
                <input
                  type="number"
                  value={cfg.brandMinPartnershipBudget}
                  onChange={(e) => setCfg({ ...cfg, brandMinPartnershipBudget: Number(e.target.value) || 0 })}
                  className="w-full mt-1 bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white"
                />
              </div>
              <div>
                <span className="text-zinc-400">SLA Soutien (heures)</span>
                <input
                  type="number"
                  value={cfg.supportSlaHours}
                  onChange={(e) => setCfg({ ...cfg, supportSlaHours: Math.max(1, Number(e.target.value) || 24) })}
                  className="w-full mt-1 bg-zinc-950 border border-zinc-700 rounded-lg px-2.5 py-1.5 text-white"
                />
              </div>
            </div>
            <button
              disabled={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onSaveOrgSettings(cfg);
                } finally {
                  setBusy(false);
                }
              }}
              className="px-4 py-2 rounded-xl bg-[#1db954] text-black text-xs font-bold cursor-pointer"
            >
              Enregistrer la configuration
            </button>
          </div>

          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 space-y-3">
            <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
              <Bell className="w-4 h-4 text-[#FFB800]" />
              Envoyer une notification officielle
            </h3>
            <select value={notifUid} onChange={(e) => setNotifUid(e.target.value)} className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white">
              <option value="">Choisir un utilisateur</option>
              {users.map((u) => (
                <option key={u.uid} value={u.uid}>{u.displayName} ({u.email})</option>
              ))}
            </select>
            <select value={notifOrg} onChange={(e) => setNotifOrg(e.target.value as OrgNotification['orgKey'])} className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white">
              <option value="communities">Communautés</option>
              <option value="festivals">Festivals</option>
              <option value="ambassadors">Ambassadeurs</option>
              <option value="collaborations">Collaborations</option>
              <option value="brands">Marques</option>
              <option value="academy">Académie</option>
              <option value="records">Records</option>
              <option value="challenges">Défis</option>
              <option value="support">Soutien</option>
            </select>
            <input value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} placeholder="Titre" className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <textarea value={notifBody} onChange={(e) => setNotifBody(e.target.value)} placeholder="Message..." className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" rows={2} />
            <button
              disabled={!notifUid || !notifTitle.trim() || !notifBody.trim()}
              onClick={async () => {
                await onSendOrgNotification({
                  userUid: notifUid,
                  orgKey: notifOrg,
                  title: notifTitle.trim(),
                  body: notifBody.trim(),
                });
                setNotifTitle('');
                setNotifBody('');
              }}
              className="px-4 py-2 rounded-xl bg-purple-600 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              Envoyer la notification
            </button>
          </div>
        </div>
      )}

      {/* 13. COMMUNITIES ADMIN */}
      {sub === 'communities' && (
        <div className="space-y-2.5">
          {communities.map((c) => (
            <div key={c.id} className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-white">{c.name} <span className="text-xs text-zinc-400">({c.visibility})</span></p>
                <p className="text-xs text-zinc-400">{c.territory} · {c.memberUids.length} membre(s) · {c.pendingMemberUids.length} en attente</p>
              </div>
              <div className="flex gap-2">
                {c.pendingMemberUids.length > 0 && (
                  <button
                    onClick={() =>
                      void onUpdateCommunity(c.id, {
                        memberUids: Array.from(new Set([...c.memberUids, ...c.pendingMemberUids])),
                        pendingMemberUids: [],
                      })
                    }
                    className="px-3 py-1 rounded-lg bg-[#1db954] text-black text-xs font-bold cursor-pointer"
                  >
                    Approuver demandes
                  </button>
                )}
                <button
                  onClick={() => void onDeleteCommunity(c.id)}
                  className="p-1.5 rounded-lg bg-red-500/15 text-red-400 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
          {communities.length === 0 && <p className="text-xs text-zinc-500">Aucune communauté créée.</p>}
        </div>
      )}

      {/* 14. FESTIVALS ADMIN */}
      {sub === 'festivals' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 grid gap-2 md:grid-cols-3">
            <input value={festTitle} onChange={(e) => setFestTitle(e.target.value)} placeholder="Titre du festival" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <select value={festScope} onChange={(e) => setFestScope(e.target.value as FestivalScope)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white">
              {Object.entries(FESTIVAL_SCOPE_LABELS).map(([k, lbl]) => <option key={k} value={k}>{lbl}</option>)}
            </select>
            <select value={festStatus} onChange={(e) => setFestStatus(e.target.value as FestivalStatus)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white">
              <option value="upcoming">À venir</option>
              <option value="invitations">Invitations ouvertes</option>
              <option value="live">En cours</option>
              <option value="completed">Terminé</option>
            </select>
            <input value={festTerr} onChange={(e) => setFestTerr(e.target.value)} placeholder="Territoire" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={festLocation} onChange={(e) => setFestLocation(e.target.value)} placeholder="Lieu" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={festEdition} onChange={(e) => setFestEdition(e.target.value)} placeholder="Édition" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input type="date" value={festStart} onChange={(e) => setFestStart(e.target.value)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input type="date" value={festEnd} onChange={(e) => setFestEnd(e.target.value)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={festInvited} onChange={(e) => setFestInvited(e.target.value)} placeholder="Invités (séparés par virgules)" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={festComps} onChange={(e) => setFestComps(e.target.value)} placeholder="Compétitions (virgules)" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={festDists} onChange={(e) => setFestDists(e.target.value)} placeholder="Distinctions (virgules)" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <textarea value={festDesc} onChange={(e) => setFestDesc(e.target.value)} placeholder="Description" className="md:col-span-2 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" rows={2} />
            <button
              disabled={!festTitle.trim()}
              onClick={async () => {
                await onSaveFestival({
                  id: '',
                  title: festTitle.trim(),
                  scope: festScope,
                  territoryLabel: festTerr.trim() || 'International',
                  editionLabel: festEdition.trim() || '2026',
                  description: festDesc.trim(),
                  startDate: festStart,
                  endDate: festEnd,
                  locationLabel: festLocation.trim() || 'En ligne',
                  invitedCreatorNames: festInvited.split(',').map((s) => s.trim()).filter(Boolean),
                  competitions: festComps.split(',').map((s) => s.trim()).filter(Boolean),
                  distinctions: festDists.split(',').map((s) => s.trim()).filter(Boolean),
                  status: festStatus,
                  createdByEmail: '',
                });
                setFestTitle('');
                setFestDesc('');
              }}
              className="px-4 py-2 rounded-xl bg-[#1db954] text-black text-xs font-bold self-end cursor-pointer"
            >
              Publier le festival
            </button>
          </div>
          {festivals.map((f) => (
            <div key={f.id} className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 flex items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-white">{f.title} ({FESTIVAL_SCOPE_LABELS[f.scope]})</p>
                <p className="text-zinc-400">{f.startDate} → {f.endDate} · {f.locationLabel}</p>
              </div>
              <button onClick={() => void onDeleteFestival(f.id)} className="text-red-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      )}

      {/* 15. AMBASSADORS ADMIN */}
      {sub === 'ambassadors' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 grid gap-2 md:grid-cols-3">
            <select value={ambUid} onChange={(e) => setAmbUid(e.target.value)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white">
              <option value="">Sélectionner un créateur</option>
              {users.map((u) => <option key={u.uid} value={u.uid}>{u.displayName} ({u.email})</option>)}
            </select>
            <input value={ambTerr} onChange={(e) => setAmbTerr(e.target.value)} placeholder="Territoire" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <select value={ambLevel} onChange={(e) => setAmbLevel(e.target.value as AmbassadorProfile['level'])} className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white">
              <option value="local">Local</option>
              <option value="national">National</option>
              <option value="african">Africain</option>
              <option value="international">International</option>
            </select>
            <input value={ambMissionTitle} onChange={(e) => setAmbMissionTitle(e.target.value)} placeholder="Première mission" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={ambMissionReward} onChange={(e) => setAmbMissionReward(e.target.value)} placeholder="Récompense vérifiée" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={ambContract} onChange={(e) => setAmbContract(e.target.value)} placeholder="Résumé du contrat" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <button
              disabled={!ambUid}
              onClick={async () => {
                const u = users.find((x) => x.uid === ambUid);
                if (!u) return;
                await onSaveAmbassador({
                  id: `amb_${u.uid}`,
                  userUid: u.uid,
                  displayName: u.artistName || u.displayName,
                  email: u.email,
                  territory: ambTerr.trim() || 'International',
                  level: ambLevel,
                  status: 'active',
                  contractSummary: ambContract.trim(),
                  missions: ambMissionTitle.trim()
                    ? [
                        {
                          id: `m_${Date.now()}`,
                          title: ambMissionTitle.trim(),
                          objective: 'Promotion officielle vérifiée',
                          rewardLabel: ambMissionReward.trim(),
                          status: 'assigned',
                        },
                      ]
                    : [],
                  verifiedScore: 0,
                  campaignReach: 0,
                });
                setAmbMissionTitle('');
              }}
              className="px-4 py-2 rounded-xl bg-[#1db954] text-black text-xs font-bold cursor-pointer"
            >
              Nommer ambassadeur
            </button>
          </div>
          {ambassadors.map((a) => (
            <div key={a.id} className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-white">{a.displayName} ({a.level} · {a.territory})</p>
                <p className="text-zinc-400">{a.missions.length} mission(s) · Score vérifié : {a.verifiedScore}</p>
              </div>
              {a.missions.some((m) => m.status === 'submitted') && (
                <button
                  onClick={() =>
                    void onSaveAmbassador({
                      ...a,
                      verifiedScore: a.verifiedScore + 10,
                      missions: a.missions.map((m) => (m.status === 'submitted' ? { ...m, status: 'verified' } : m)),
                    })
                  }
                  className="px-3 py-1 rounded-lg bg-[#1db954] text-black font-bold cursor-pointer"
                >
                  Vérifier mission (+10)
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 16. COLLABORATIONS */}
      {sub === 'collaborations' && (
        <div className="space-y-2">
          {collaborations.map((c) => (
            <div key={c.id} className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 flex items-center justify-between text-xs">
              <div>
                <p className="font-bold text-white">{c.title} ({c.format})</p>
                <p className="text-zinc-400">{c.initiatorName} · {c.status} · {c.participantUids.length} participant(s)</p>
              </div>
              <button onClick={() => void onDeleteCollaboration(c.id)} className="text-red-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      )}

      {/* 17. BRAND PARTNERSHIPS */}
      {sub === 'partnerships' && (
        <div className="space-y-2.5">
          {brandPartnerships.map((bp) => (
            <div key={bp.id} className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-white">{bp.offerTitle} · {bp.budgetAmount}</p>
                <p className="text-zinc-400">{bp.brandName} → {bp.creatorName} · {bp.status}</p>
              </div>
              {bp.status === 'pending_admin' && (
                <div className="flex gap-2">
                  <button onClick={() => void onUpdateBrandPartnership(bp, 'approved', 'Validé par administration')} className="px-3 py-1 rounded-lg bg-[#1db954] text-black font-bold cursor-pointer">Valider</button>
                  <button onClick={() => void onUpdateBrandPartnership(bp, 'rejected', 'Non conforme')} className="px-3 py-1 rounded-lg bg-red-500/20 text-red-400 font-bold cursor-pointer">Refuser</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 18. ACADEMY ADMIN */}
      {sub === 'academy' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              onClick={async () => {
                for (const preset of DEFAULT_ACADEMY_STARTER_COURSES) {
                  await onSaveAcademyCourse(preset);
                }
              }}
              className="px-3 py-1.5 rounded-lg bg-purple-600 text-white text-xs font-semibold cursor-pointer inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" /> Charger 3 cours officiels
            </button>
          </div>
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 grid gap-2 md:grid-cols-3">
            <input value={crsTitle} onChange={(e) => setCrsTitle(e.target.value)} placeholder="Titre du cours" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <select value={crsCat} onChange={(e) => setCrsCat(e.target.value as AcademyCategory)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white">
              {Object.entries(ACADEMY_CATEGORY_LABELS).map(([k, lbl]) => <option key={k} value={k}>{lbl}</option>)}
            </select>
            <select value={crsLevel} onChange={(e) => setCrsLevel(e.target.value as AcademyCourse['level'])} className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white">
              <option value="debutant">Débutant</option>
              <option value="intermediaire">Intermédiaire</option>
              <option value="avance">Avancé</option>
            </select>
            <input value={crsDur} onChange={(e) => setCrsDur(e.target.value)} placeholder="Durée (minutes)" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={crsVideo} onChange={(e) => setCrsVideo(e.target.value)} placeholder="URL vidéo (https://...)" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={crsRes} onChange={(e) => setCrsRes(e.target.value)} placeholder="URL ressource (https://...)" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={crsCert} onChange={(e) => setCrsCert(e.target.value)} placeholder="Titre du certificat" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={crsLessons} onChange={(e) => setCrsLessons(e.target.value)} placeholder="Leçons (séparées par virgules)" className="md:col-span-2 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <textarea value={crsDesc} onChange={(e) => setCrsDesc(e.target.value)} placeholder="Description" className="md:col-span-2 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" rows={2} />
            <button
              disabled={!crsTitle.trim()}
              onClick={async () => {
                await onSaveAcademyCourse({
                  id: '',
                  title: crsTitle.trim(),
                  description: crsDesc.trim(),
                  category: crsCat,
                  level: crsLevel,
                  durationMinutes: Math.max(1, Number(crsDur) || 20),
                  videoUrl: crsVideo.trim() || undefined,
                  resourceUrl: crsRes.trim() || undefined,
                  keyLessons: crsLessons.split(',').map((s) => s.trim()).filter(Boolean),
                  certificateTitle: crsCert.trim() || 'Certificat Sonora',
                  isPublished: true,
                  sortOrder: academyCourses.length + 1,
                });
                setCrsTitle('');
                setCrsDesc('');
              }}
              className="px-4 py-2 rounded-xl bg-[#1db954] text-black text-xs font-bold self-end cursor-pointer"
            >
              Publier le cours
            </button>
          </div>
          {academyCourses.map((c) => (
            <div key={c.id} className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 flex items-center justify-between text-xs">
              <span className="font-bold text-white">{c.title} · {c.durationMinutes} min</span>
              <button onClick={() => void onDeleteAcademyCourse(c.id)} className="text-red-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
        </div>
      )}

      {/* 19. RECORDS VERIFICATION */}
      {sub === 'records' && (
        <div className="space-y-2.5">
          {creatorRecords.map((r) => (
            <div key={r.id} className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-white">{r.title} — <span className="text-[#1db954]">{r.metricValueLabel}</span></p>
                <p className="text-zinc-400">{RECORD_TYPE_LABELS[r.type]} · {r.creatorName} · {r.status}</p>
              </div>
              {r.status === 'pending_verification' && (
                <div className="flex gap-2">
                  <button onClick={() => void onReviewRecord(r, 'verified')} className="px-3 py-1 rounded-lg bg-[#1db954] text-black font-bold cursor-pointer inline-flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> Vérifier & Publier</button>
                  <button onClick={() => void onReviewRecord(r, 'rejected')} className="px-3 py-1 rounded-lg bg-red-500/20 text-red-400 font-bold cursor-pointer">Refuser</button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* 21. CHALLENGES ADMIN */}
      {sub === 'challenges' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-zinc-900 border border-zinc-800 p-4 grid gap-2 md:grid-cols-3">
            <input value={chTitle} onChange={(e) => setChTitle(e.target.value)} placeholder="Titre du défi" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={chCat} onChange={(e) => setChCat(e.target.value)} placeholder="Catégorie" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={chTerr} onChange={(e) => setChTerr(e.target.value)} placeholder="Territoire" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={chSponsor} onChange={(e) => setChSponsor(e.target.value)} placeholder="Sponsor (optionnel)" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input type="date" value={chStart} onChange={(e) => setChStart(e.target.value)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input type="date" value={chEnd} onChange={(e) => setChEnd(e.target.value)} className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={chReward} onChange={(e) => setChReward(e.target.value)} placeholder="Récompense" className="bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <input value={chRules} onChange={(e) => setChRules(e.target.value)} placeholder="Règlement" className="md:col-span-2 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" />
            <textarea value={chDesc} onChange={(e) => setChDesc(e.target.value)} placeholder="Description" className="md:col-span-2 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-white" rows={2} />
            <div className="flex flex-col justify-end gap-2">
              <label className="text-xs text-zinc-300 inline-flex items-center gap-1.5">
                <input type="checkbox" checked={chAllowVote} onChange={(e) => setChAllowVote(e.target.checked)} /> Vote public autorisé
              </label>
              <button
                disabled={!chTitle.trim()}
                onClick={async () => {
                  await onSaveChallenge({
                    id: '',
                    title: chTitle.trim(),
                    category: chCat.trim() || 'Général',
                    description: chDesc.trim(),
                    rules: chRules.trim(),
                    sponsorName: chSponsor.trim() || undefined,
                    territory: chTerr.trim() || 'International',
                    startDate: chStart,
                    endDate: chEnd,
                    allowPublicVote: chAllowVote,
                    rewardLabel: chReward.trim() || 'Trophée',
                    status: 'open',
                    createdByEmail: '',
                  });
                  setChTitle('');
                  setChDesc('');
                }}
                className="px-4 py-2 rounded-xl bg-[#1db954] text-black text-xs font-bold cursor-pointer"
              >
                Lancer le défi
              </button>
            </div>
          </div>

          {challenges.map((ch) => (
            <div key={ch.id} className="rounded-xl bg-zinc-900 border border-zinc-800 p-3 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-white">{ch.title} ({ch.status})</span>
                <div className="flex gap-1.5">
                  {(['open', 'voting', 'completed'] as const).map((st) => (
                    <button key={st} onClick={() => void onSaveChallenge({ ...ch, status: st })} className="px-2 py-1 rounded bg-zinc-800 text-zinc-200 cursor-pointer">{st}</button>
                  ))}
                  <button onClick={() => void onDeleteChallenge(ch.id)} className="text-red-400 cursor-pointer"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              {challengeEntries
                .filter((e) => e.challengeId === ch.id)
                .map((e) => (
                  <div key={e.id} className="flex flex-wrap items-center justify-between gap-2 bg-zinc-950 rounded-lg px-3 py-2">
                    <span>{e.workTitle} — {e.creatorName} ({e.moderationStatus}, {e.publicVotes} votes)</span>
                    <div className="flex gap-1.5">
                      {e.moderationStatus === 'pending' && (
                        <button onClick={() => void onUpdateChallengeEntry(e, { moderationStatus: 'approved' })} className="px-2 py-0.5 rounded bg-[#1db954] text-black font-bold cursor-pointer">Approuver</button>
                      )}
                      {!e.isWinner && e.moderationStatus === 'approved' && (
                        <button onClick={() => void onUpdateChallengeEntry(e, { isFinalist: true, isWinner: true })} className="px-2 py-0.5 rounded bg-amber-400 text-black font-bold cursor-pointer">Désigner Lauréat</button>
                      )}
                    </div>
                  </div>
                ))}
            </div>
          ))}
        </div>
      )}

      {/* 23. SUPPORT TICKETS */}
      {sub === 'support' && (
        <div className="space-y-3">
          {supportTickets.map((t) => (
            <div key={t.id} className="rounded-xl bg-zinc-900 border border-zinc-800 p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-bold text-white">{t.subject} ({SUPPORT_CATEGORY_LABELS[t.category]} · {t.priority})</p>
                <span className="text-amber-400 font-semibold">{t.status}</span>
              </div>
              <p className="text-zinc-400">{t.userName} ({t.userEmail}) : {t.description}</p>
              <div className="flex flex-wrap gap-2">
                <input
                  value={adminReplies[t.id] || ''}
                  onChange={(e) => setAdminReplies((prev) => ({ ...prev, [t.id]: e.target.value }))}
                  placeholder="Réponse de l'administration..."
                  className="flex-1 min-w-[200px] bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-1.5 text-white"
                />
                <button
                  onClick={async () => {
                    await onUpdateSupportTicket(t, 'in_review', adminReplies[t.id]);
                    setAdminReplies((prev) => ({ ...prev, [t.id]: '' }));
                  }}
                  className="px-3 py-1.5 rounded-lg bg-purple-600 text-white font-semibold cursor-pointer"
                >
                  En cours
                </button>
                <button
                  onClick={async () => {
                    await onUpdateSupportTicket(t, 'resolved', adminReplies[t.id] || 'Demande traitée.');
                    setAdminReplies((prev) => ({ ...prev, [t.id]: '' }));
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#1db954] text-black font-bold cursor-pointer"
                >
                  Résoudre
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
