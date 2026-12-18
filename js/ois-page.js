(() => {
  'use strict';

  function announce(message) {
    const region = document.getElementById('ois-announcer');
    if (!region) return;
    region.textContent = '';
    requestAnimationFrame(() => {
      region.textContent = message;
    });
  }

  function wireCopyButton(button, getText, label) {
    if (!button) return;
    button.addEventListener('click', () => {
      const text = getText();
      if (!text || !navigator.clipboard) return;
      navigator.clipboard.writeText(text).then(() => {
        const original = button.textContent;
        button.textContent = 'Copied!';
        announce(`Copied ${label} to clipboard.`);
        setTimeout(() => {
          button.textContent = original;
        }, 1800);
      });
    });
  }

  /* =========================================================================
     1. Interactive OIS Architecture & Lifecycle Diagram
     ========================================================================= */

  const DIAGRAM_MODES = {
    rag: {
      pill: 'action: "UPSERT" • RAG / Vector Mode',
      banner: 'Extracts content, runs composable pipeline.steps[] + governance, records ois:provenance.steps[], and indexes chunks with FAIL_CLOSED ACLs & ReBAC.',
      stages: [
        {
          id: 'source',
          stepLabel: 'Stage 1',
          title: 'Source & Trigger',
          key: 'source + trigger + metadata',
          badge: 'RFC 8693 + anyOf',
          summary: 'A repository connector or agentic trigger reads the source object, preserving multi-valued metadata (anyOf scalar or array) and delegated RFC 8693 identity.',
          rules: [
            'Captures source.type, sanitized source.instance URI (no credentials), and connectorVersion.',
            'Multi-valued ECM/BPM properties (e.g. author, cmis:*) remain lossless arrays via anyOf.',
            'Agentic runs record onBehalfOf (human sub) and actorAgent (act.sub) inside ois:provenance.'
          ],
          tags: ['source.instance', 'trigger.mode: AGENTIC', 'RFC 8693', 'anyOf metadata'],
          filename: 'stage-1-source-envelope.json',
          code: `{
  "id": "doc-554032-sp",
  "action": "UPSERT",
  "source": {
    "type": "sharepoint",
    "instance": "https://contoso.sharepoint.com/sites/Finance",
    "connectorVersion": "1.0.5"
  },
  "metadata": {
    "title": "FY26 M&A Strategy",
    "author": ["Alice Martin", "Marco Bianchi"],
    "ois:provenance": {
      "jobId": "scenario-knowledge-ingestion-12",
      "triggeredBy": "mcp-agent",
      "onBehalfOf": "alice.martin@contoso.com",
      "actorAgent": "spiffe://contoso.com/agent/research-copilot"
    }
  }
}`
        },
        {
          id: 'claimcheck',
          stepLabel: 'Stage 2',
          title: 'Claim Check & Digest',
          key: 'content.claimCheckUri + sha256',
          badge: 'Zero-Loss Binary',
          summary: 'Large binaries are offloaded out-of-band via the Claim Check pattern so event brokers stay lightweight while SHA-256 checksums guarantee byte-level integrity.',
          rules: [
            'Event messages carry content.claimCheckUri instead of inline binary payloads.',
            'Hex-encoded content.sha256 (64 hex chars) and content.sizeBytes enable deduplication & verification.',
            'content.mimeType follows RFC 2046 media type conventions.'
          ],
          tags: ['claimCheckUri', 'sha256', 'sizeBytes', 'mimeType'],
          filename: 'stage-2-claim-check.json',
          code: `{
  "content": {
    "mimeType": "application/pdf",
    "claimCheckUri": "ofs://ozone-cluster/claims/doc-554032-sp.pdf",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "sizeBytes": 1842910
  }
}`
        },
        {
          id: 'pipeline',
          stepLabel: 'Stage 3',
          title: 'Composable Steps & Governance',
          key: 'spec.pipeline.steps[] + ois:governance',
          badge: 'ALLOW / REDACT / DROP',
          summary: 'Ordered transformation steps extract text, classify or map metadata, and evaluate the in-flight Governance Gate before chunking or embedding.',
          rules: [
            'Declared via spec.pipeline.steps[] (extract-text, governance, metadata, filter, provider plugins).',
            'Governance emits ALLOW, REDACT (with redactionCategories), or DROP (fail-closed rejection).',
            'Only the runtime pipeline writes ois:governance; source-claimed blocks are stripped.'
          ],
          tags: ['pipeline.steps[]', 'ois:governance', 'Presidio PII', 'failClosed: true'],
          filename: 'stage-3-governance-gate.json',
          code: `{
  "metadata": {
    "ois:governance": {
      "decision": "REDACT",
      "redacted": true,
      "redactionCategories": ["EMAIL", "IBAN", "PHONE"],
      "policyId": "eu-ai-act-pii-gate-v1",
      "evaluatedAt": "2026-12-16T14:25:10Z"
    }
  }
}`
        },
        {
          id: 'provenance',
          stepLabel: 'Stage 4',
          title: 'Per-Step Provenance',
          key: 'ois:provenance.steps[]',
          badge: 'New in OIS 1.0',
          summary: 'Every processing step appends an immutable audit record capturing the engine, model checksum, SPDX licenses, external egress flag, confidence, and decisions.',
          rules: [
            'Records step order, provider, engine/engineVersion, model, and sha256 modelChecksum.',
            'Tracks SPDX licenses[] and external (whether content left the installation).',
            'Protected key: sources and plugins cannot forge or overwrite ois:provenance.steps.'
          ],
          tags: ['ois:provenance.steps[]', 'modelChecksum', 'SPDX licenses', 'external: false'],
          filename: 'stage-4-step-provenance.json',
          code: `{
  "metadata": {
    "ois:provenance": {
      "jobId": "scenario-knowledge-ingestion-12",
      "ingestedAt": "2026-12-16T14:25:11Z",
      "steps": [
        {
          "step": "extract-text",
          "use": "extract-text",
          "engine": "Apache Tika",
          "engineVersion": "4.2.0",
          "licenses": ["Apache-2.0"],
          "external": false,
          "at": "2026-12-16T14:25:09Z"
        },
        {
          "step": "pii-governance",
          "use": "governance",
          "family": "pii",
          "provider": "presidio",
          "engine": "Microsoft Presidio",
          "licenses": ["MIT"],
          "external": false,
          "decision": "REDACT",
          "at": "2026-12-16T14:25:10Z"
        }
      ]
    }
  }
}`
        },
        {
          id: 'delivery',
          stepLabel: 'Stage 5',
          title: 'Fail-Closed Vector Delivery',
          key: 'security + Vector / MCP',
          badge: 'FAIL_CLOSED + ReBAC',
          summary: 'Chunks and embeddings are persisted with Fail-Closed ACLs and optional OpenFGA ReBAC tuples so MCP agents and RAG queries never leak unauthorized context.',
          rules: [
            'evaluationPolicy: FAIL_CLOSED — empty permissions always deny everyone (never public).',
            'Explicit deny entries override read/write; effective access intersects folder & document ACLs.',
            'Optional relationships[] preserve OpenFGA / Zanzibar tuples alongside static ACLs.'
          ],
          tags: ['FAIL_CLOSED', 'permissions[]', 'OpenFGA relationships[]', 'Secure MCP'],
          filename: 'stage-5-security-envelope.json',
          code: `{
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": true,
    "permissions": [
      { "identity": "GROUP_FINANCE", "identityType": "oauth-group", "access": "read" },
      { "identity": "GROUP_CONTRACTORS", "identityType": "oauth-group", "access": "deny" }
    ],
    "relationships": [
      { "user": "group:finance#member", "relation": "viewer", "object": "document:doc-554032-sp" }
    ]
  }
}`
        }
      ]
    },

    sidecar: {
      pill: 'action: "UPSERT" • Archive & Sidecar Migration Mode',
      banner: 'Streams bit-for-bit binaries plus persistent <key>.ois.json sidecars to Apache Ozone, AWS S3, or NFS/SMB File Systems—and optionally projects rows into Apache Iceberg / S3 Tables.',
      stages: [
        {
          id: 'source',
          stepLabel: 'Stage 1',
          title: 'ECM Source & Scope',
          key: 'source + cmis:* / onbase.*',
          badge: 'Zero-Loss Metadata',
          summary: 'Migration connectors read source binaries, native ECM hierarchies, multi-valued properties, and source ACLs without vectorization overhead.',
          rules: [
            'Preserves original repository identity (source.type, source.instance, connectorVersion).',
            'Captures multi-valued ECM attributes (cmis:*, onbase.*, doxis.*) without lossy flattening.',
            'Supports dry-run discovery, four-eyes approval gates, and idempotency keys.'
          ],
          tags: ['CMIS / Alfresco / OnBase', 'anyOf arrays', 'requiresApproval'],
          filename: 'migration-1-source.json',
          code: `{
  "id": "doc-889120-cmis-ozone",
  "action": "UPSERT",
  "source": {
    "type": "cmis",
    "instance": "https://alfresco.company.com/alfresco/api/-default-/public/cmis/versions/1.1/atom",
    "connectorVersion": "1.0.5"
  },
  "metadata": {
    "title": "Project Titan - Q3 M&A Due Diligence",
    "author": ["Alice Martin", "Marco Bianchi"],
    "cmis:objectId": "workspace://SpacesStore/889120-titan-dd",
    "cmis:isLatestVersion": true
  }
}`
        },
        {
          id: 'claimcheck',
          stepLabel: 'Stage 2',
          title: 'Binary & SHA-256 Verification',
          key: 'content.sha256 + sidecarUri',
          badge: 'Bit-for-Bit Verified',
          summary: 'Original binaries are streamed directly to the archive target and verified with SHA-256 checksums before committing the companion <key>.ois.json sidecar.',
          rules: [
            'Computes and verifies SHA-256 across source read and target persistence (verifySha256: true).',
            'Records content.sidecarUri pointing to the companion <key>.ois.json envelope.',
            'Atomic temp-file writes and read-back verification prevent partial archive corruption.'
          ],
          tags: ['verifySha256', 'sidecarUri', 'atomic writes'],
          filename: 'migration-2-binary-integrity.json',
          code: `{
  "content": {
    "mimeType": "application/pdf",
    "claimCheckUri": "s3://enterprise-archive/ma-vault/q3/project-titan.pdf",
    "sidecarUri": "s3://enterprise-archive/ma-vault/q3/project-titan.pdf.ois.json",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "sizeBytes": 2485910
  }
}`
        },
        {
          id: 'pipeline',
          stepLabel: 'Stage 3',
          title: 'Governed Archive Steps',
          key: 'pipeline.steps[] + governance',
          badge: 'Archive Governance',
          summary: 'Governance is decoupled from RAG mode: archive and migration runs can run extract-text, migration-mapping, throttle, and governance steps before writing.',
          rules: [
            'Governance runs in MIGRATION mode too, rejecting prohibited documents as SKIPPED/REJECTED.',
            'Supports migration-mapping (source field mapping, required checks, folder path rules).',
            'Optional sidecarEnabled: false for binary-only S3 buckets (when tombstones are not archived).'
          ],
          tags: ['migration-mapping', 'governance in archive', 'throttle'],
          filename: 'migration-3-pipeline-steps.json',
          code: `{
  "spec": {
    "pipeline": {
      "steps": [
        { "id": "map-fields", "use": "migration-mapping", "config": { "folderMode": "keep" } },
        { "id": "extract", "use": "extract-text" },
        { "id": "gate", "use": "governance", "provider": "presidio", "config": { "defaultAction": "REDACT" } }
      ]
    },
    "output": { "type": "s3", "sidecarEnabled": true, "verifySha256": true }
  }
}`
        },
        {
          id: 'provenance',
          stepLabel: 'Stage 4',
          title: 'Sidecar Lineage & Audit',
          key: 'ois:provenance.steps[]',
          badge: 'CI Conformance Tested',
          summary: 'The persisted <key>.ois.json sidecar embeds full job, delegated agent, and per-step lineage—continuously validated against the canonical OIS schema in CI.',
          rules: [
            'OisSidecarConformanceTest validates Ozone, S3, and FileSystem sidecars with format assertions.',
            'Stores engine/model versions, SPDX licenses, and external egress flags per step.',
            'Enables "Migrate Now, AI Later" re-indexing without re-crawling decommissioned ECMs.'
          ],
          tags: ['OisSidecarConformanceTest', 'ois:provenance.steps[]', 'Migrate Now, AI Later'],
          filename: 'migration-4-sidecar-lineage.json',
          code: `{
  "metadata": {
    "ois:provenance": {
      "jobId": "job-agentic-ma-migration-042",
      "triggeredBy": "mcp-agent",
      "onBehalfOf": "alice.martin@company.com",
      "ingestedAt": "2026-12-16T14:25:11Z",
      "steps": [
        { "step": "map-fields", "use": "migration-mapping", "at": "2026-12-16T14:25:08Z" },
        { "step": "gate", "use": "governance", "provider": "presidio", "external": false, "decision": "REDACT", "at": "2026-12-16T14:25:10Z" }
      ]
    }
  }
}`
        },
        {
          id: 'delivery',
          stepLabel: 'Stage 5',
          title: 'Object, FileSystem & Iceberg',
          key: 'S3 / Ozone / NFS / S3 Tables',
          badge: 'Sidecars + Lakehouse',
          summary: 'Writes companion .ois.json sidecars to Apache Ozone, AWS S3, or NFS/SMB file systems and optionally projects typed rows into Apache Iceberg / Amazon S3 Tables.',
          rules: [
            'Supports Apache Ozone, AWS S3, and local/NFS/SMB File Systems with ACL-aware sidecar reads via MCP.',
            'Optional Amazon S3 Tables / Apache Iceberg sink writes one queryable Parquet row per document.',
            'Resumable sidecar-to-table reconciliation rebuilds missing lakehouse rows from .ois.json sidecars.'
          ],
          tags: ['Apache Ozone', 'AWS S3 + S3 Tables', 'NFS/SMB FileSystem', 'Apache Iceberg'],
          filename: 'migration-5-sidecar-delivery.json',
          code: `{
  "id": "doc-889120-cmis-ozone",
  "action": "UPSERT",
  "content": {
    "mimeType": "application/pdf",
    "sidecarUri": "file:///mnt/archive/legal/project-titan.pdf.ois.json",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": true,
    "permissions": [
      { "identity": "GROUP_MA_DEAL_TEAM", "identityType": "cmis-group", "access": "read" }
    ]
  }
}`
        }
      ]
    },

    delete: {
      pill: 'action: "DELETE" • Tombstone Lifecycle Mode',
      banner: 'Propagates source deletions, HTTP 404/410 responses, or BPMN revocations as lightweight OIS DELETE tombstones with deny-all security across every downstream sink.',
      stages: [
        {
          id: 'source',
          stepLabel: 'Stage 1',
          title: 'Deletion Detected',
          key: 'action: "DELETE"',
          badge: 'CDC / 404 / BPMN',
          summary: 'Incremental delta crawls, StormCrawler HTTP 404/410 streams, or BPMN transition events emit a canonical OIS DELETE tombstone with only id and source required.',
          rules: [
            'Schema conditional (if action == DELETE) relaxes content/metadata requirements for fast tombstones.',
            'Preserves the exact document id and source.type / source.instance for deterministic routing.',
            'Supports BPMN PROCESS_TERMINATED / ACL_UPDATED immediate revocation events.'
          ],
          tags: ['action: DELETE', 'HTTP 404/410', 'bpmn:transitionEvent'],
          filename: 'delete-1-tombstone.json',
          code: `{
  "id": "https://example.com/docs/deprecated-policy",
  "action": "DELETE",
  "source": {
    "type": "stormcrawler",
    "instance": "https://example.com"
  },
  "metadata": {
    "http.status": "410",
    "deletedAt": "2026-12-16T12:00:00Z"
  }
}`
        },
        {
          id: 'claimcheck',
          stepLabel: 'Stage 2',
          title: 'Zero-Binary Payload',
          key: 'No Binary Transfer',
          badge: 'Lightweight Event',
          summary: 'Tombstones omit raw binary payloads and claim checks, moving through Kafka with per-document partition keying so deletes never overtake prior upserts.',
          rules: [
            'Per-document Kafka partition key guarantees strict ordering between UPSERT and DELETE.',
            'No binary extraction or embedding compute is wasted on deleted documents.',
            'Idempotent processing allows safe retries and dead-letter replay.'
          ],
          tags: ['Partition Keyed', 'Zero Binary Overhead', 'Idempotent'],
          filename: 'delete-2-event-envelope.json',
          code: `{
  "id": "doc-889120-cmis-ozone",
  "action": "DELETE",
  "source": {
    "type": "cmis",
    "instance": "https://alfresco.company.com/alfresco/api/-default-/public/cmis/versions/1.1/atom"
  }
}`
        },
        {
          id: 'pipeline',
          stepLabel: 'Stage 3',
          title: 'Governance Rejection Purge',
          key: 'on-rejected-update: purge',
          badge: 'Policy Revocation',
          summary: 'If a previously indexed document is modified to contain prohibited data and rejected by the Governance Gate, the pipeline can automatically emit a DELETE tombstone.',
          rules: [
            'Prevents stale pre-violation chunks from lingering in vector stores after a DROP decision.',
            'Records the rejection in the Lakehouse audit ledger as SKIPPED / REJECTED.',
            'Requires no manual operator intervention to enforce compliance.'
          ],
          tags: ['Governance DROP', 'Stale Chunk Purge', 'Audit Ledger'],
          filename: 'delete-3-governance-purge.json',
          code: `{
  "id": "doc-554032-sp",
  "action": "DELETE",
  "source": {
    "type": "sharepoint",
    "instance": "https://contoso.sharepoint.com/sites/Finance"
  },
  "metadata": {
    "ois:governance": {
      "decision": "DROP",
      "policyId": "restricted-pii-policy",
      "evaluatedAt": "2026-12-16T15:02:00Z"
    }
  }
}`
        },
        {
          id: 'provenance',
          stepLabel: 'Stage 4',
          title: 'Deny-All Tombstone Security',
          key: 'permissions: [] (FAIL_CLOSED)',
          badge: 'Never Public',
          summary: 'Archived tombstone sidecars explicitly set FAIL_CLOSED with an empty permissions array so a deleted document can never accidentally become readable.',
          rules: [
            'Security.denyAll() writes evaluationPolicy: FAIL_CLOSED, inheritanceEnabled: false, permissions: [].',
            'Verified in CI by OisSidecarConformanceTest across Ozone, S3, and FileSystem writers.',
            'Preserves deletion provenance and timestamps for regulatory audits.'
          ],
          tags: ['Security.denyAll()', 'FAIL_CLOSED', 'Audit Proof'],
          filename: 'delete-4-tombstone-security.json',
          code: `{
  "id": "doc-889120-cmis-ozone",
  "action": "DELETE",
  "source": {
    "type": "alfresco",
    "instance": "https://ecm.example.com/alfresco"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": false,
    "permissions": []
  }
}`
        },
        {
          id: 'delivery',
          stepLabel: 'Stage 5',
          title: 'Synchronized Sink Cleanup',
          key: 'Vector + Trash + Iceberg DELETE',
          badge: 'End-to-End Sync',
          summary: 'Every downstream sink interprets action: "DELETE" natively: purging vector chunks, archiving tombstones or moving files to trash, and writing Iceberg DELETE rows.',
          rules: [
            'Vector stores (pgvector, Milvus, Qdrant, Solr, OpenSearch, Elasticsearch) delete all chunks by id.',
            'Archive sinks (S3, Ozone, FileSystem) write tombstone sidecars or move binaries to bounded trash.',
            'Apache SeaTunnel maps tombstones to RowKind.DELETE; Iceberg / S3 Tables write DELETE rows.'
          ],
          tags: ['Vector Purge', 'ARCHIVE_TOMBSTONE', 'RowKind.DELETE', 'Iceberg DELETE'],
          filename: 'delete-5-sink-actions.json',
          code: `{
  "tombstonePropagation": {
    "vectorStores": "DELETE all chunks WHERE document_id = 'doc-889120-cmis-ozone'",
    "s3AndOzone": "Write .tombstones/<key>.ois.json with action: DELETE & permissions: []",
    "fileSystem": "Move binary to bounded .trash/ + update <file>.ois.json tombstone",
    "icebergAndS3Tables": "Commit DELETE row for document_id in Iceberg table",
    "seaTunnel": "Emit SeaTunnelRow with RowKind.DELETE"
  }
}`
        }
      ]
    }
  };

  let activeMode = 'rag';
  let activeStageIdx = 0;
  let walkthroughTimer = null;

  const modeButtons = Array.from(document.querySelectorAll('.ois-mode-btn'));
  const stageButtons = Array.from(document.querySelectorAll('.ois-stage-node'));
  const modePillEl = document.getElementById('ois-mode-pill');
  const modeBannerEl = document.getElementById('ois-mode-banner-text');
  const inspectorTitle = document.getElementById('ois-inspector-title');
  const inspectorSummary = document.getElementById('ois-inspector-summary');
  const inspectorRules = document.getElementById('ois-inspector-rules');
  const inspectorTags = document.getElementById('ois-inspector-tags');
  const inspectorFilename = document.getElementById('ois-inspector-filename');
  const inspectorCode = document.getElementById('ois-inspector-code');
  const playBtn = document.getElementById('ois-play-btn');
  const nextBtn = document.getElementById('ois-next-btn');

  function renderDiagram() {
    const mode = DIAGRAM_MODES[activeMode];
    if (!mode) return;

    modeButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === activeMode));
    });

    if (modePillEl) modePillEl.textContent = mode.pill;
    if (modeBannerEl) modeBannerEl.textContent = mode.banner;

    mode.stages.forEach((stage, idx) => {
      const btn = stageButtons[idx];
      if (!btn) return;
      btn.setAttribute('aria-pressed', String(idx === activeStageIdx));
      const numEl = btn.querySelector('.ois-stage-step-num');
      const titleEl = btn.querySelector('.ois-stage-title');
      const keyEl = btn.querySelector('.ois-stage-key');
      const badgeEl = btn.querySelector('.ois-stage-badge');
      if (numEl) numEl.textContent = stage.stepLabel;
      if (titleEl) titleEl.textContent = stage.title;
      if (keyEl) keyEl.textContent = stage.key;
      if (badgeEl) badgeEl.textContent = stage.badge;
    });

    const stage = mode.stages[activeStageIdx];
    if (!stage) return;

    if (inspectorTitle) inspectorTitle.textContent = `${stage.stepLabel}: ${stage.title}`;
    if (inspectorSummary) inspectorSummary.textContent = stage.summary;
    if (inspectorRules) {
      inspectorRules.replaceChildren(
        ...stage.rules.map((rule) => {
          const li = document.createElement('li');
          li.textContent = rule;
          return li;
        })
      );
    }
    if (inspectorTags) {
      inspectorTags.replaceChildren(
        ...stage.tags.map((tag) => {
          const span = document.createElement('span');
          span.className = 'ois-inspector-tag';
          span.textContent = tag;
          return span;
        })
      );
    }
    if (inspectorFilename) inspectorFilename.textContent = stage.filename;
    if (inspectorCode) inspectorCode.textContent = stage.code;
  }

  function stopWalkthrough() {
    if (walkthroughTimer) {
      clearInterval(walkthroughTimer);
      walkthroughTimer = null;
    }
    if (playBtn) {
      playBtn.textContent = '▶ Play Walkthrough';
      playBtn.setAttribute('aria-pressed', 'false');
    }
  }

  modeButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      stopWalkthrough();
      activeMode = btn.dataset.mode;
      activeStageIdx = 0;
      renderDiagram();
      announce(`Switched OIS diagram to ${btn.textContent.trim()}.`);
    });
  });

  stageButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      stopWalkthrough();
      activeStageIdx = idx;
      renderDiagram();
      const stage = DIAGRAM_MODES[activeMode].stages[idx];
      announce(`Inspecting ${stage.stepLabel}: ${stage.title}.`);
    });
  });

  if (nextBtn) {
    nextBtn.addEventListener('click', () => {
      stopWalkthrough();
      activeStageIdx = (activeStageIdx + 1) % 5;
      renderDiagram();
      const stage = DIAGRAM_MODES[activeMode].stages[activeStageIdx];
      announce(`Moved to ${stage.stepLabel}: ${stage.title}.`);
    });
  }

  if (playBtn) {
    playBtn.addEventListener('click', () => {
      if (walkthroughTimer) {
        stopWalkthrough();
        announce('Paused OIS diagram walkthrough.');
        return;
      }
      playBtn.textContent = '⏸ Pause Walkthrough';
      playBtn.setAttribute('aria-pressed', 'true');
      announce('Started OIS diagram walkthrough.');
      walkthroughTimer = setInterval(() => {
        activeStageIdx = (activeStageIdx + 1) % 5;
        renderDiagram();
      }, 3200);
    });
  }

  wireCopyButton(
    document.getElementById('ois-inspector-copy'),
    () => inspectorCode ? inspectorCode.textContent : '',
    'OIS stage JSON snippet'
  );

  renderDiagram();

  /* =========================================================================
     2. Interactive OIS Schema Explorer (Moved & Updated from Home Page)
     ========================================================================= */

  const SCHEMAS = {
    standard: {
      file: 'sample-document.json',
      code: `{
  "id": "doc-554032-sp",
  "action": "UPSERT",
  "source": { "type": "sharepoint", "instance": "https://contoso.sharepoint.com/sites/Finance", "connectorVersion": "1.0.5" },
  "content": { "mimeType": "application/pdf", "sidecarUri": "ofs://.../doc.pdf.ois.json", "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855" },
  "metadata": {
    "title": "Fiscal Strategy",
    "author": ["Alice Martin", "Marco Bianchi"],
    "ois:governance": { "decision": "REDACT", "redacted": true, "redactionCategories": ["EMAIL", "IBAN"] }
  },
  "security": { "evaluationPolicy": "FAIL_CLOSED", "inheritanceEnabled": true, "permissions": [] }
}`
    },
    sidecar: {
      file: 'sample-document-sidecar-migration.json',
      code: `{
  "id": "doc-889120-cmis-ozone",
  "action": "UPSERT",
  "source": {
    "type": "cmis",
    "instance": "https://alfresco.company.com/alfresco/api/-default-/public/cmis/versions/1.1/atom",
    "connectorVersion": "1.0.5"
  },
  "content": {
    "mimeType": "application/pdf",
    "text": "Q3 M&A Due Diligence Summary for Project Titan. Contact: [REDACTED]",
    "claimCheckUri": "ofs://ozone-cluster/enterprise-lake/ma-vault/q3/project-titan.pdf",
    "sidecarUri": "ofs://ozone-cluster/enterprise-lake/ma-vault/q3/project-titan.pdf.ois.json",
    "sha256": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    "sizeBytes": 2485910
  },
  "metadata": {
    "title": "Project Titan - Q3 M&A Due Diligence",
    "author": ["Alice Martin", "Marco Bianchi"],
    "lastModified": "2026-10-15T14:22:00Z",
    "cmis:objectId": "workspace://SpacesStore/889120-titan-dd",
    "cmis:isLatestVersion": true,
    "ois:provenance": {
      "jobId": "job-agentic-ma-migration-042",
      "triggeredBy": "mcp-agent",
      "onBehalfOf": "alice.martin@company.com",
      "actorAgent": "spiffe://company.com/agent/migration-copilot",
      "ingestedAt": "2026-10-15T14:25:11Z",
      "steps": [
        {
          "step": "extract-text",
          "use": "extract-text",
          "engine": "Apache Tika",
          "engineVersion": "4.2.0",
          "licenses": ["Apache-2.0"],
          "external": false,
          "at": "2026-10-15T14:25:09Z"
        },
        {
          "step": "pii-governance",
          "use": "governance",
          "family": "pii",
          "provider": "presidio",
          "engine": "Microsoft Presidio",
          "licenses": ["MIT"],
          "external": false,
          "decision": "REDACT",
          "at": "2026-10-15T14:25:10Z"
        }
      ]
    },
    "ois:governance": {
      "decision": "REDACT",
      "redacted": true,
      "redactionCategories": ["EMAIL", "PHONE", "IBAN"],
      "policyId": "eu-ai-act-pii-gate-v1",
      "evaluatedAt": "2026-10-15T14:25:10Z"
    }
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": true,
    "permissions": [
      { "identity": "GROUP_MA_DEAL_TEAM", "identityType": "cmis-group", "access": "read" },
      { "identity": "GROUP_EXTERNAL_CONTRACTORS", "identityType": "cmis-group", "access": "deny" }
    ],
    "relationships": [
      { "user": "group:ma-deal-team#member", "relation": "viewer", "object": "document:doc-889120-cmis-ozone" }
    ]
  }
}`
    },
    agenticJob: {
      file: 'sample-job-agentic-migration.json',
      code: `{
  "version": "ois/v1alpha1",
  "metadata": {
    "name": "agentic-cmis-to-ozone-ma-migration",
    "owner": "enterprise-architecture-team"
  },
  "spec": {
    "trigger": {
      "mode": "AGENTIC",
      "dryRun": false,
      "idempotencyKey": "ma-q3-migration-2026-10-15-001",
      "requiresApproval": true,
      "delegatedIdentity": {
        "onBehalfOf": "alice.martin@company.com",
        "actorAgent": "spiffe://company.com/agent/migration-copilot",
        "scopes": ["ois:discover", "ois:migrate:write"]
      },
      "scopeOverrides": {
        "folderPaths": ["/Sites/corporate-development/documentLibrary/Q3-MA"],
        "maxDocuments": 500
      }
    },
    "connector": {
      "type": "cmis-source",
      "config": { "repositoryId": "-default-", "authentication": { "type": "oauth2-on-behalf-of" } }
    },
    "pipeline": {
      "governance": {
        "enabled": true,
        "defaultAction": "REDACT",
        "failClosed": true,
        "piiRedaction": { "enabled": true, "categories": ["EMAIL", "SSN", "IBAN"] }
      },
      "steps": [
        { "id": "extract-text", "use": "extract-text" },
        { "id": "pii-governance", "use": "governance", "provider": "presidio", "config": { "defaultAction": "REDACT" } }
      ]
    },
    "output": {
      "type": "ozone",
      "sidecarEnabled": true,
      "verifySha256": true,
      "config": { "volume": "enterprise-lake", "bucket": "ma-vault", "keyPrefix": "q3/" }
    }
  }
}`
    },
    filesystemSidecar: {
      file: 'filesystem-ois-sidecar.json',
      code: `{
  "$schema": "https://opencrawling.org/schemas/ois-document-schema.json",
  "id": "onbase://prod/documents/904182",
  "action": "UPSERT",
  "source": {
    "type": "onbase",
    "instance": "https://onbase.company.local/api",
    "connectorVersion": "1.0.5"
  },
  "content": {
    "mimeType": "application/pdf",
    "sidecarUri": "file:///mnt/nfs-archive/contracts/2026/MSA-904182.pdf.ois.json",
    "sha256": "9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08",
    "sizeBytes": 612480
  },
  "metadata": {
    "title": "Master Services Agreement 904182",
    "onbase.documentType": ["Vendor Contract"],
    "ois:provenance": {
      "jobId": "scenario-repository-migration-07",
      "triggeredBy": "scheduler",
      "ingestedAt": "2026-12-16T08:15:00Z",
      "steps": [
        { "step": "map", "use": "migration-mapping", "at": "2026-12-16T08:14:59Z" }
      ]
    }
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": false,
    "permissions": [
      { "identity": "legal-archive-readers", "identityType": "group", "access": "read" }
    ]
  }
}`
    },
    sharepoint: {
      file: 'sharepoint-ois-document.json',
      code: `{
  "id": "sharepoint://contoso.sharepoint.com,11111111-2222-3333,66666666-7777-8888/drives/b!drive123/items/01ABCDEF23456789",
  "action": "UPSERT",
  "source": {
    "type": "sharepoint",
    "instance": "https://graph.microsoft.com/v1.0",
    "siteUrl": "https://contoso.sharepoint.com/sites/Engineering"
  },
  "content": {
    "mimeType": "application/pdf",
    "claimCheckUri": "ofs://s3v/claims/sharepoint-01ABCDEF23456789.bin"
  },
  "metadata": {
    "name": "Architecture-Decision-Record-012.pdf",
    "title": "ADR 012 - Event Driven Ingestion",
    "sharepoint.siteName": "Engineering",
    "sharepoint.driveName": "Documents",
    "sharepoint.path": "/Architecture/Architecture-Decision-Record-012.pdf",
    "sharepoint_field_Department": "Platform Engineering",
    "sharepoint_field_Confidentiality": "Internal"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": true,
    "permissions": [
      { "identity": "alice@contoso.com", "identityType": "user", "access": "read" },
      { "identity": "dddd4444-eeee-5555-ffff-666666666666", "identityType": "group", "access": "read" }
    ]
  }
}`
    },
    googledrive: {
      file: 'googledrive-ois-document.json',
      code: `{
  "id": "googledrive://drives/0AO_SUPPORT/files/doc-reset",
  "action": "UPSERT",
  "source": {
    "type": "googledrive",
    "instance": "https://www.googleapis.com/drive/v3"
  },
  "content": {
    "mimeType": "text/html",
    "claimCheckUri": "ofs://s3v/claims/gdrive-doc-reset.html"
  },
  "metadata": {
    "title": "Password Reset Procedure",
    "url": "https://docs.google.com/document/d/doc-reset/edit",
    "googledrive.breadcrumbs": "Support Knowledge Base > Procedures",
    "googledrive.versionKey": "v:14",
    "googledrive_prop_department": "Support"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": false,
    "permissions": [
      { "identity": "alice@example.com", "identityType": "user", "access": "write" },
      { "identity": "support@example.com", "identityType": "group", "access": "read" }
    ]
  }
}`
    },
    confluence: {
      file: 'confluence-ois-document.json',
      code: `{
  "id": "confluence://acme.atlassian.net/spaces/ENG/pages/100",
  "action": "UPSERT",
  "source": {
    "type": "confluence",
    "instance": "https://acme.atlassian.net/wiki"
  },
  "content": {
    "mimeType": "text/html",
    "claimCheckUri": "ofs://s3v/claims/confluence-eng-100.html"
  },
  "metadata": {
    "title": "Architecture Root",
    "confluence.spaceKey": "ENG",
    "confluence.contentType": "page",
    "tags": ["kb", "architecture"],
    "confluence_prop_owner": "platform-team"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": false,
    "permissions": [
      { "identity": "alice@example.com", "identityType": "user", "access": "read" },
      { "identity": "engineering", "identityType": "group", "access": "read" }
    ]
  }
}`
    },
    mfiles: {
      file: 'mfiles-ois-document.json',
      code: `{
  "id": "mfiles://C0B3B52E-6512-4BD8-8F2B-2A8E9A349201/objects/0/48192",
  "action": "UPSERT",
  "source": {
    "type": "mfiles",
    "instance": "https://mfiles.example.com/REST"
  },
  "content": {
    "mimeType": "application/pdf",
    "claimCheckUri": "ofs://s3v/claims/mfiles-48192-7.bin"
  },
  "metadata": {
    "name": "Global Vendor NDA - Final Signed.pdf",
    "mfiles.className": "Non-Disclosure Agreement",
    "mfiles.version": "3",
    "mfiles_prop_customer": "Cyberdyne Systems"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": false,
    "permissions": [
      { "identity": "mfiles:user:12", "identityType": "user", "access": "read" },
      { "identity": "mfiles:user:9", "identityType": "user", "access": "deny" }
    ]
  }
}`
    },
    documentum: {
      file: 'documentum-ois-document.json',
      code: `{
  "id": "documentum://corp_repo/documents/090277b680000101",
  "action": "UPSERT",
  "source": {
    "type": "documentum",
    "instance": "https://documentum.company.com/dctm-rest"
  },
  "content": {
    "mimeType": "application/pdf",
    "claimCheckUri": "ofs://s3v/claims/documentum-090277b680000101.bin"
  },
  "metadata": {
    "title": "SOP 402 - Regulatory Submission Workflow",
    "documentum.repository": "corp_repo",
    "documentum.type": "sop_document",
    "documentum.folderPath": ["/Regulatory/Submissions/SOPs"],
    "documentum_attr_compliance_level": "GxP-Critical"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": false,
    "permissions": [
      { "identity": "rcosta", "identityType": "user", "access": "read" },
      { "identity": "qa_auditors", "identityType": "group", "access": "read" },
      { "identity": "contractors", "identityType": "group", "access": "deny" }
    ]
  }
}`
    },
    zammad: {
      file: 'zammad-ois-document.json',
      code: `{
  "id": "zammad://support.acme.com/tickets/4821/internal",
  "action": "UPSERT",
  "source": {
    "type": "zammad",
    "instance": "https://support.acme.com"
  },
  "content": {
    "mimeType": "text/html",
    "claimCheckUri": "ofs://s3v/claims/zammad-4821-internal.html"
  },
  "metadata": {
    "title": "SSO SAML 2.0 signature validation failure [Internal Notes]",
    "zammad.ticketId": "4821",
    "zammad.group": "Tier-2-Identity-Security",
    "zammad.priority": "3 high",
    "zammad.internal": "true"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": true,
    "permissions": [
      { "identity": "zammad-group-Tier-2-Identity-Security", "identityType": "group", "access": "read" }
    ]
  }
}`
    },
    email: {
      file: 'email-ois-document.json',
      code: `{
  "id": "mail://alice%40example.com/064be188295a2c24cb3f77ded48c0f33a3d3d9ab3a07cbea5f671809a096ac4c",
  "action": "UPSERT",
  "source": {
    "type": "email",
    "instance": "imaps://outlook.office365.com:993/alice@example.com"
  },
  "content": {
    "mimeType": "text/plain",
    "claimCheckUri": "ofs://s3v/claims/mail-helios-root.txt"
  },
  "metadata": {
    "title": "Project Helios Contract",
    "mail.from": ["legal@example.com"],
    "mail.to": ["alice@example.com"],
    "mail.folder": ["INBOX", "Archive"],
    "mail.attachmentCount": "1"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": false,
    "permissions": [
      { "identity": "alice@example.com", "identityType": "user", "access": "read" },
      { "identity": "legal-review", "identityType": "group", "access": "read" }
    ]
  }
}`
    },
    openarch: {
      file: 'openarch-ois-document.json',
      code: `{
  "id": "openarch://default/7c1e2f8a-4b3d-4e5f-9a0b-1c2d3e4f5a6b",
  "action": "UPSERT",
  "source": {
    "type": "openarch",
    "instance": "http://openarch:8080"
  },
  "content": {
    "mimeType": "application/pdf",
    "claimCheckUri": "ofs://s3v/claims/openarch-7c1e2f8a.bin"
  },
  "metadata": {
    "title": "enterprise_msa_2026.pdf",
    "sys_primaryType": "SysFile",
    "sys_mixinTypes": ["SysHasEmbeddings"],
    "parquetSchema": "com.hyland.openarch.embeddings.avro.Embedding"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": true,
    "permissions": [
      { "identity": "legal", "identityType": "group", "access": "read" },
      { "identity": "restricted_user", "identityType": "user", "access": "deny" }
    ]
  }
}`
    },
    grpc: {
      file: 'grpc-push-ois-document.json',
      code: `{
  "id": "grpc://push-job-1/contracts/enterprise_msa_2026.pdf",
  "action": "UPSERT",
  "source": {
    "type": "grpc-push",
    "instance": "grpc://0.0.0.0:9096"
  },
  "content": {
    "mimeType": "application/pdf",
    "claimCheckUri": "ofs://s3v/claims/grpc-push-job-1-9f3a8c12.bin"
  },
  "metadata": {
    "title": "Enterprise Master Services Agreement 2026",
    "grpc.rpcMethod": "PushDocument",
    "grpc.tlsMode": "mTLS",
    "traceparent": "00-4bf92f3577b34da6a3ce929d0e0e4736-00f067aa0ba902b7-01"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": true,
    "permissions": [
      { "identity": "legal-counsel", "identityType": "group", "access": "read" },
      { "identity": "external-contractor", "identityType": "user", "access": "deny" }
    ]
  }
}`
    },
    doxis: {
      file: 'doxis-ois-document.json',
      code: `{
  "id": "doxis://ACME/DB1/documents/3f2a9c1e-5b7d-4e8a-9c0f-1a2b3c4d5e6f",
  "action": "UPSERT",
  "source": {
    "type": "doxis",
    "instance": "https://csb.enterprise.local/restws/publicws/rest/api/v1"
  },
  "content": { "mimeType": "application/pdf" },
  "metadata": {
    "title": "Master Services Agreement 2026",
    "doxis.customer": "ACME",
    "doxis.repository": "DB1",
    "doxis.documentClass": "ContractDocument",
    "doxis_desc_ObjectNumberExternal": "CTR-2026-0042"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": true,
    "permissions": [
      { "identity": "ACME/Legal", "identityType": "group", "access": "read" },
      { "identity": "ACME/restricted.user", "identityType": "user", "access": "deny" }
    ]
  }
}`
    },
    jdbc: {
      file: 'jdbc-tabular-record.json',
      code: `{
  "id": "support_tickets:10482",
  "action": "UPSERT",
  "source": { "type": "jdbc", "instance": "jdbc:postgresql://crm-db/support" },
  "content": {
    "mimeType": "text/markdown",
    "text": "# Support Ticket 10482\\nTitle: Unable to connect to SSO gateway\\nStatus: IN_PROGRESS\\nOwner: alice"
  },
  "metadata": {
    "table_name": "support_tickets",
    "primary_key": "10482",
    "tenant_id": "acme_corp",
    "is_tabular": true
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": false,
    "permissions": [
      { "identity": "alice", "identityType": "user", "access": "read" },
      { "identity": "it_support", "identityType": "group", "access": "read" }
    ]
  }
}`
    },
    delete: {
      file: 'sample-document-delete.json',
      code: `{
  "id": "https://example.com/docs/deprecated-policy",
  "action": "DELETE",
  "source": {
    "type": "stormcrawler",
    "instance": "https://example.com"
  },
  "metadata": {
    "stormcrawler.status": "DELETED",
    "http.status": "404",
    "deletedAt": "2026-09-03T12:00:00Z"
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": false,
    "permissions": []
  }
}`
    },
    cmis: {
      file: 'sample-document-cmis.json',
      code: `{
  "id": "cmis-doc-9032",
  "action": "UPSERT",
  "source": { "type": "cmis", "instance": "https://ecm.example.com/alfresco/cmis/atom" },
  "content": { "mimeType": "application/vnd.openxmlformats-officedocument.wordprocessingml.document" },
  "metadata": {
    "cmis:objectId": "9032-abcd-1234",
    "cmis:objectTypeId": "cmis:document",
    "cmis:name": "Q3_Report.docx",
    "cmis:createdBy": "admin",
    "cmis:creationDate": "2026-07-13T12:00:00Z",
    "cmis:isLatestVersion": true
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": true,
    "permissions": [{ "identity": "accounting-group", "identityType": "cmis-group", "access": "read" }]
  }
}`
    },
    bpmn: {
      file: 'sample-document-bpmn2.json',
      code: `{
  "id": "workflow-proc-88371-finance",
  "action": "UPSERT",
  "source": { "type": "bpmn2", "instance": "https://bpms.company.com/engine-rest" },
  "content": { "mimeType": "application/json" },
  "metadata": {
    "bpmn:processInstanceId": "proc-88371-finance",
    "bpmn:processDefinitionKey": "invoice-approval",
    "bpmn:status": "ACTIVE",
    "bpmn:transitionEvent": {
      "eventType": "TASK_ASSIGNED",
      "timestamp": "2026-10-15T09:12:00Z",
      "previousStatus": "DRAFT",
      "newStatus": "IN_REVIEW"
    },
    "bpmn:activeTasks": [
      { "taskId": "task-55291", "taskName": "Review Invoice", "assignee": "jsmith", "candidateGroups": ["Finance-Admins"] }
    ]
  },
  "security": {
    "evaluationPolicy": "FAIL_CLOSED",
    "inheritanceEnabled": false,
    "permissions": [
      { "identity": "Finance-Admins", "identityType": "bpmn-candidate-group", "access": "read" },
      { "identity": "jsmith", "identityType": "bpmn-assignee", "access": "read" }
    ]
  }
}`
    }
  };

  const tablist = document.getElementById('ois-schema-tablist');
  const schemaTabs = tablist ? Array.from(tablist.querySelectorAll('.ois-schema-tab')) : [];
  const schemaFilenameEl = document.getElementById('schema-filename');
  const schemaCodeEl = document.getElementById('schema-code-block');
  const schemaPanelEl = document.getElementById('ois-schema-panel');

  function selectSchemaTab(tab, { moveFocus = false } = {}) {
    const key = tab.getAttribute('data-schema');
    const data = SCHEMAS[key];
    if (!data) return;

    schemaTabs.forEach((t) => {
      const selected = t === tab;
      t.setAttribute('aria-selected', String(selected));
      t.toggleAttribute('focusgroupstart', selected);
      t.setAttribute('tabindex', selected ? '0' : '-1');
    });

    if (schemaFilenameEl) schemaFilenameEl.textContent = data.file;
    if (schemaCodeEl) schemaCodeEl.textContent = data.code;
    if (schemaPanelEl) schemaPanelEl.setAttribute('aria-labelledby', tab.id);

    tab.scrollIntoView({ block: 'nearest', inline: 'nearest', container: 'nearest' });
    if (moveFocus) tab.focus();
  }

  schemaTabs.forEach((tab) => {
    tab.addEventListener('click', () => selectSchemaTab(tab));
    tab.addEventListener('focus', () => {
      if (Object.hasOwn(HTMLElement.prototype, 'focusGroup')) {
        selectSchemaTab(tab);
      }
    });
  });

  if (tablist) {
    tablist.addEventListener('keydown', (event) => {
      if (Object.hasOwn(HTMLElement.prototype, 'focusGroup')) return;
      const current = schemaTabs.indexOf(document.activeElement);
      if (current === -1) return;

      let next = null;
      if (event.key === 'ArrowRight') next = (current + 1) % schemaTabs.length;
      else if (event.key === 'ArrowLeft') next = (current - 1 + schemaTabs.length) % schemaTabs.length;
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = schemaTabs.length - 1;

      if (next !== null) {
        event.preventDefault();
        selectSchemaTab(schemaTabs[next], { moveFocus: true });
      }
    });
  }

  wireCopyButton(
    document.getElementById('schema-copy-btn'),
    () => schemaCodeEl ? schemaCodeEl.textContent : '',
    'OIS schema JSON example'
  );
})();
