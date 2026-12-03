// JavaScript functionality for OpenCrawling Landing Page

document.addEventListener('DOMContentLoaded', () => {
  // Initialize all interactive components
  initThemeToggle();
  initArchHover();
  initSlider();
  initSimulator();
  initTabs();
  initCodeCopy();
  initSvgAnimation();
  initMobileMenu();
});

/* ==========================================
   1. Theme Toggle Management
   ========================================== */
function initThemeToggle() {
  const toggleBtn = document.getElementById('theme-toggle');
  if (!toggleBtn) return;

  const html = document.documentElement;

  // Retrieve theme preference from localStorage, fallback to system preference
  const savedTheme = localStorage.getItem('theme');
  const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  
  // Set initial theme
  const initialTheme = savedTheme || (systemPrefersDark ? 'dark' : 'light');
  applyTheme(initialTheme);

  toggleBtn.addEventListener('click', () => {
    const currentTheme = html.classList.contains('dark') ? 'dark' : 'light';
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    applyTheme(newTheme);
  });

  function applyTheme(theme) {
    if (theme === 'dark') {
      html.classList.remove('light');
      html.classList.add('dark');
      html.style.colorScheme = 'dark';
    } else {
      html.classList.remove('dark');
      html.classList.add('light');
      html.style.colorScheme = 'light';
    }
    localStorage.setItem('theme', theme);
  }
}

/* ==========================================
   2. Architecture Diagram Interactive Hover
   ========================================== */
const ARCH_DETAILS = {
  sources: {
    title: "Content Sources (Repository Connectors)",
    desc: "Pluggable connectors that authenticate and scan or receive enterprise data streams (Hyland Content Innovation Cloud via HXP REST & OAuth2, Microsoft SharePoint Online via Microsoft Graph v1.0, Google Drive & Shared Drives via Drive REST API v3 with pure RS256 Service Account auth, Atlassian Confluence Cloud REST API v2+v1 & Data Center REST API v1 with structure-aware Storage XHTML macro conversion, M-Files via MFWS REST & VAF, Hyland OpenArch via paged HXQL, IBM FileNet P8 via Content Services GraphQL/CSGQL, OpenText Documentum via REST Services & DQL, Zammad Helpdesk & Knowledge Base via REST API v1, Email (IMAP/IMAPS with M365 & Gmail XOAUTH2, streaming mbox, Maildir, and EML via oc-mail-core), Apache Jackrabbit 2.x and Oak/Sling via DavEx or Sling JSON, Apache Pony Mail (Foal) via rate-limited REST API or direct read-only Elasticsearch/OpenSearch index mode, gRPC Push Streaming over HTTP/2 & Protobuf v3, Doxis 4 ECM, Relational Databases via JDBC, OASIS CMIS repositories, Amazon S3, local File Systems, Apache Iceberg tables, Alfresco ACS, Alfresco Process Services (APS), Flowable BPMN, Camunda BPMN, Web Crawler on Java 25 Virtual Threads with SSRF Guard, and Apache StormCrawler). Jackrabbit supports recursive JCR tree traversal or paged JCR-SQL2/QueryBuilder discovery, nt:file and AEM dam:Asset binaries, metadata extraction, incremental watermarks, tombstones, discovery APIs, document fetch, and fail-closed ACL mapping. Pony Mail messages reuse oc-mail-core for MIME structure, attachments, thread IDs and mail.* metadata; public-list ACLs are explicit opt-in and unmapped private lists fail closed."
  },
  core: {
    title: "Ingestion Core Engine (oc-core) & Governance Gate",
    desc: "The scanning, chunking, and governance coordinator. Leverages Java 25 virtual threads to run repository connectors, enforce in-flight Pre-Embedding Governance Gates (ALLOW, REDACT, DROP policy evaluation), extract text with Apache Tika 4, split documents into semantic chunks (using TokenTextSplitter), and publish Chunk Messages to the 'opencrawling-chunks' Kafka topic. Also serves dynamic on-demand ingestion requests triggered by AI agents."
  },
  kafka: {
    title: "Apache Kafka Message Broker",
    desc: "The central broker carrying decoupled event streams. Manages three main topics: 'opencrawling-ingestion' for scanned metadata, 'opencrawling-chunks' for text-extracted chunks, and 'opencrawling-embedded' for precomputed vector embeddings."
  },
  outputs: {
    title: "Outputs: Vector Stores, Parquet Bridges, ECM Archives, Lakehouses & Migration Sinks",
    desc: "Persists payloads according to the job pipeline mode. In RAG mode (default), writes precomputed vectors and chunks into vector engines: Hyland Content Innovation Cloud (HXP multipart document archival and versioning), Hyland OpenArch (Parquet Vector Bridge conforming to embedding.avsc), Apache SeaTunnel (100+ sink fan-out), Luxir, Apache Solr 10, Vespa, pgvector, Milvus, Qdrant, Elasticsearch 8.x/9.x, or OpenSearch 2.x/3.x. In Lakehouse mode, writes structured Parquet tables into Apache Iceberg with ACID snapshot commits, REST/Hive/Glue catalogs, and dynamic schema evolution. In Enterprise ECM Archival & Migration modes, archives governed documents, typed descriptors, electronic files (Akten), Zero-Trust OIS ACLs, and zero-copy Blueline SOAP content links into SER Group Doxis 4 (CSB REST API 14.4.1 via DoxisStoreWriterConsumer with read-back verify & rollback), replicates hierarchies and native ACEs into Alfresco Content Services (ACS) via REST API v1, writes JCR hierarchies, typed metadata, streamed binaries, and synchronized ACEs to Jackrabbit/Oak via DavEx or Sling, or streams bit-for-bit binaries and OIS metadata sidecars (.ois.json) into Amazon S3, Apache Ozone (ofs RPC / S3G), or local/NFS/SMB File Systems (atomic temp-file writes, SHA-256 read-back verification, POSIX/NTFS/NFSv4 ACLs, and finished-marker sidecars) without vectorization overhead."
  },
  ui: {
    title: "Vite + React Admin Dashboard",
    desc: "A premium admin interface (oc-admin-ui) for administrators. Provides live telemetry on job queues, connector scheduling, Kafka consumer offsets, document-level audit logs, and status reports."
  },
  ollama: {
    title: "Embedding Consumer (Legacy - now part of oc-embedding-service)",
    desc: "Handles vector generation asynchronously via the local Ollama server."
  },
  embedding: {
    title: "oc-embedding-service (Decoupled Embedding Microservice)",
    desc: "A new stateless, horizontally scalable microservice that consumes chunk messages from the Kafka 'opencrawling-chunks' topic. The EmbeddingModelFactory dynamically routes chunks to the configured model engine (Ollama, OpenAI, HuggingFace) and publishes the resulting high-dimensional vectors to the 'opencrawling-embedded' topic. Scale out instantly with: docker compose scale oc-embedding-service=N."
  },
  db: {
    title: "PostgreSQL & Redis Cache Stack",
    desc: "PostgreSQL manages persistent state (job schedules, connector configurations, and audit reports). Redis manages high-speed ephemeral cache (repository access tokens, authority session mappings, and rate-limiting counters)."
  },
  security: {
    title: "Authority Service & Token Mapping",
    desc: "Built-in security translator. Maps user search identities (Active Directory SIDs, OAuth groups) to document ACLs. Ensures that subsequent RAG or search queries return only the files a user has permission to see."
  },
  mcp: {
    title: "Zero-Trust Data Provider Agent & Active Ingestion Engine (MCP Server)",
    desc: "Transforms OpenCrawling into an autonomous Data Provider Agent for enterprise Multi-Agent Systems (MAS). Beyond secure context retrieval with explicit deny precedence (McpAclEvaluator), autonomous agents can dynamically explore repository hierarchies without downloading binaries (DiscoveryMcpTools), trigger on-demand targeted crawls and single-document sync (DynamicJobMcpTools), inspect OIS Lakehouse sidecars with cryptographic provenance (SidecarMcpTools), and evaluate in-flight pre-embedding governance gates (ALLOW/REDACT/DROP) under delegated OAuth 2.0 RFC 8693 authorization."
  },
  agents: {
    title: "Autonomous AI Agents & Multi-Agent Systems (MAS)",
    desc: "Client-side autonomous agent frameworks (Claude Desktop, Cursor, Antigravity, LangChain, AutoGen, CrewAI) interacting via Model Context Protocol (MCP) over Streamable HTTP and SSE. Agents act with verified JWT bearer tokens or delegated RFC 8693 onBehalfOf credentials to dynamically command ingestion and query enterprise knowledge."
  },
  claimcheck: {
    title: "Claim Check Store (Apache Ozone & S3)",
    desc: "Offloads multi-megabyte binary document payloads from Kafka topics. Connectors store raw content in Apache Ozone with dual client strategies: Native Ozone Client (ofs:// direct RPC transport on port 9862 for maximum throughput) and S3 Gateway (s3g HTTP on port 9878), circulating lightweight URI references through Kafka."
  }
};

function initArchHover() {
  const detailTitle = document.getElementById('arch-detail-title');
  const detailDesc = document.getElementById('arch-detail-desc');
  const nodeGroups = document.querySelectorAll('.node-group');
  
  if (!detailTitle || !detailDesc || nodeGroups.length === 0) return;

  nodeGroups.forEach(group => {
    const nodeId = group.getAttribute('data-node');
    if (!nodeId || !ARCH_DETAILS[nodeId]) return;

    // Hover events
    group.addEventListener('mouseenter', () => {
      showDetail(nodeId);
    });

    group.addEventListener('focusin', () => {
      showDetail(nodeId);
    });

    // Reset instruction if mouse leaves
    group.addEventListener('mouseleave', () => {
      resetDetail();
    });
  });

  function showDetail(id) {
    const data = ARCH_DETAILS[id];
    detailTitle.textContent = data.title;
    detailDesc.textContent = data.desc;
    
    // Highlight the card slightly
    const card = document.getElementById('arch-detail');
    if (card) {
      card.style.borderColor = 'var(--accent-color)';
      card.style.boxShadow = '0 0 15px var(--accent-glow)';
    }
  }

  function resetDetail() {
    detailTitle.textContent = "System Architecture";
    detailDesc.textContent = "Hover over or tap any node in the architecture diagram to view how OpenCrawling orchestrates the high-speed data flow and security controls.";
    
    const card = document.getElementById('arch-detail');
    if (card) {
      card.style.borderColor = 'var(--card-border)';
      card.style.boxShadow = 'none';
    }
  }
}

/* ==========================================
   3. Live Ingestion Simulator
   ========================================== */
const SIMULATOR_DATA = {
  'hyland-cic': {
    files: [
      { name: "hxp://documents/e4a1b2c3-d4e5 (Vendor_Master_Agreement_2026.pdf) [HXP Content REST API]", size: "3.7 MB", acls: ["tenant-enterprise-01/group:finance:read", "tenant-enterprise-01/user:jane.doe:write", "tenant-enterprise-01/user:external_contractor:deny"] },
      { name: "hxp://documents/f8b9c0d1-e2f3 (Quarterly_Financial_Audit.docx) [Pre-Crawl Discovery /explore]", size: "2.3 MB", acls: ["tenant-enterprise-01/group:auditors:read", "tenant-enterprise-01/user:cfo:read"] },
      { name: "hxp://documents/a1b2c3d4-e5f6 (Obsolete_Policy_2025.pdf) [DELETE Tombstone / DocumentAction.DELETE]", size: "0 B", acls: ["tenant-enterprise-01/group:compliance:read"] }
    ],
    logs: {
      scan: "HylandCicRepositoryConnector triggered. Authenticating via Hyland IdP OAuth2 client_credentials at https://identity.hylandcloud.com/connect/token. Exploring folder hierarchy and document items at https://api.content.hylandcloud.com/api/content/folders (tenantId: tenant-enterprise-01)...",
      claimCheck: "Crawler traversed folder tree and executed pre-crawl dry-run estimation via Java 25 Virtual Threads. Streamed binary payloads from /api/content/documents/{id}/content to ClaimCheckStore, mapped HXP ACEs to OIS SecurityConfig with tenant qualification and explicit-deny precedence, and published hxp:// URIs to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim-check streams. Extracted document text and custom HXP metadata attributes via Apache Tika PipesForkParser, split into token chunks, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed HXP document chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension vectors with tenant-qualified Zero-Trust ACL SIDs; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted Hyland CIC embeddings, document attributes, and Zero-Trust ACL SIDs into the vector destination; purged DELETE tombstone (Obsolete_Policy_2025.pdf) from the index."
    }
  },
  openarch: {
    files: [
      { name: "openarch://default/7c1e2f8a-4b3d (SysFile: enterprise_msa_2026.pdf) [HXQL /api/query]", size: "3.1 MB", acls: ["group:legal:read", "user:elena.weber:write", "user:restricted_user:deny"] },
      { name: "openarch://default/9a4d1e2b-8c7f (SysFile: q3_architecture_blueprint.docx) [SysHasEmbeddings]", size: "1.9 MB", acls: ["group:cloud-architects:read", "user:Administrator:admin"] },
      { name: "openarch://default/4f8b2a1c-3d9e (SysFile: msa_annex_pricing.pdf) [Incremental sys_modified]", size: "840 KB", acls: ["group:procurement:read", "group:legal:write"] }
    ],
    logs: {
      scan: "OpenArchRepositoryConnector triggered. Connecting to Hyland OpenArch REST API at http://openarch:8080 (Header: X-HXCS-Repository: default). Executing paged HXQL query 'SELECT * FROM SysFile' via POST /api/query...",
      claimCheck: "Crawler harvested page batch via Java 25 StructuredTaskScope on virtual thread lane 'openarch-crawler-lane'. Streamed binaries from /api/download/{id} to ClaimCheckStore (Apache Ozone), mapped sys_acl ACEs to OIS SecurityConfig, and published openarch:// URIs to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim-check streams. Extracted document text and OpenArch sys_* metadata via Apache Tika PipesForkParser, split into token chunks, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed OpenArch document chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension vectors with Zero-Trust OIS security rules; published to 'opencrawling-embedded'.",
      vector: "OpenArchStoreWriterConsumer buffered embedded chunks, serialized 1024-dim vectors into SNAPPY Apache Parquet (embedding.avsc / com.hyland.openarch.embeddings.avro.Embedding), and uploaded Parquet vector bridge + SysFile ACLs to Hyland OpenArch (/api/upload)."
    }
  },
  filenet: {
    files: [
      { name: "filenet://default/Document/{10A2B3C4-D5E6-7F8A-9B0C-1D2E3F4A5B6C} (master_services_agreement.pdf) [CSGQL /content-services/graphql]", size: "4.2 MB", acls: ["group:Legal:read", "user:john.doe:write", "group:Contractors:deny"] },
      { name: "filenet://default/Document/{98FEDCBA-0123-4567-89AB-CDEF01234567} (annual_audit_report_2026.docx) [ActiveMarkingFilter bypassed]", size: "2.1 MB", acls: ["group:Compliance:read", "user:Administrator:admin"] },
      { name: "filenet://default/Document/{55443322-1100-AABB-CCDD-EEFF00112233} (quarterly_tax_filing.pdf) [Incremental dateCreated]", size: "910 KB", acls: ["group:Finance:read", "group:Executive:read"] }
    ],
    logs: {
      scan: "FileNetRepositoryConnector triggered. Authenticating with IBM FileNet P8 via Content Services GraphQL API (CSGQL) endpoint at https://filenet:9443/content-services/graphql. Executing GraphQL paged query across Document classes with ActiveMarkingFilter...",
      claimCheck: "Crawler harvested document batch via Java 25 Virtual Threads. Streamed binary content streams to ClaimCheckStore, extracted Content Services accessControlList (ACEs) mapped to OIS SecurityConfig with explicit-deny precedence, and published filenet:// URIs to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim-check streams. Extracted document text and FileNet custom property definitions via Apache Tika PipesForkParser, split into token chunks, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed FileNet document chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension vectors with Zero-Trust OIS security rules; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted FileNet embeddings, custom document properties, and Zero-Trust ACL SIDs into the vector destination."
    }
  },
  documentum: {
    files: [
      { name: "documentum://corp_repo/documents/090277b680000101 (standard_operating_procedure_gxp.pdf) [DQL /dctm-rest]", size: "3.4 MB", acls: ["group:qa_auditors:read", "user:rcosta:read", "group:contractors:deny"] },
      { name: "documentum://corp_repo/documents/090277b680000102 (regulatory_submission_dossier.pdf) [preferRendition: pdf]", size: "5.8 MB", acls: ["group:regulatory_affairs:read", "user:mallory:read"] },
      { name: "documentum://corp_repo/documents/090277b680000103 (clinical_trial_protocol_amendment.docx) [Incremental r_modify_date]", size: "1.2 MB", acls: ["group:clinical_ops:read", "group:biometrics:read"] }
    ],
    logs: {
      scan: "DocumentumRepositoryConnector triggered. Authenticating with OpenText Documentum via REST Services at https://dctm:8443/dctm-rest/repositories/corp_repo. Keyset cursor query running over dm_document (ORDER BY r_modify_date, r_object_id)...",
      claimCheck: "Crawler harvested document page via Java 25 Virtual Threads. Streamed LOCAL enclosure binaries to ClaimCheckStore, resolved dm_acl permissions with explicit-deny precedence and required-group exclusion, and published documentum:// URIs to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim-check streams. Extracted document text, custom type attributes (documentum_attr_*), and folder paths via Apache Tika PipesForkParser, split into token chunks, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed Documentum document chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension vectors with Zero-Trust OIS security rules; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted Documentum embeddings, custom attributes, and Zero-Trust ACL SIDs into the vector destination."
    }
  },
  email: {
    files: [
      { name: "mail://alice%40example.com/064be188... (Project Helios Contract) [INBOX + Archive Deduplicated]", size: "18.4 KB", acls: ["user:alice@example.com:read", "group:legal-review:read"] },
      { name: "mail://alice%40example.com/064be188.../attachments/0 (helios-clause.pdf) [Child Attachment + Inherited ACL]", size: "412 KB", acls: ["user:alice@example.com:read", "group:legal-review:read"] },
      { name: "mail://alice%40example.com/b01d4b85... (Re: Project Helios Contract) [IMAP EXPUNGE DELETE Tombstone]", size: "0 B", acls: ["user:alice@example.com:read"] }
    ],
    logs: {
      scan: "EmailRepositoryConnector triggered. Acquired OAuth2 XOAUTH2 token (client_credentials, scope=https://outlook.office365.com/.default) and opened bounded IMAPS session (maxConnections=2) to outlook.office365.com:993. Checked UIDVALIDITY=1042, HIGHESTMODSEQ=8819 (CONDSTORE), and fetched incremental UIDs across INBOX and Archive...",
      claimCheck: "oc-mail-core (Apache James Mime4j + Jsoup) parsed RFC 5322 streams on Java 25 Virtual Threads: preferred text/plain over sanitized HTML, emitted helios-clause.pdf as attachment child inheriting parent ACL, kept winmail.dat/S/MIME opaque, deduplicated Message-ID across INBOX & Archive, resolved shared mail.threadId, detected expunged UID 412, and published OIS UPSERT & DELETE tombstones to 'opencrawling-documents'.",
      tika: "IngestionConsumer retrieved claim-check streams. Parsed message bodies and helios-clause.pdf via Apache Tika 4 PipesForkParser, applied Pre-Embedding PII Governance gate, preserved mail.* metadata, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed Email message and attachment chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension vectors stamped with fail-closed owner and delegate ACLs; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted Email embeddings and Zero-Trust ACL SIDs into the vector destination; purged expunged message DELETE tombstone so MCP Zero-Trust queries strictly isolate mailbox content to authorized readers."
    }
  },
  ponymail: {
    files: [
      { name: "ponymail://lists.apache.org/dev@ponymail.apache.org/pm-2026-0418 (Thread: Reproducible build discussion) [RFC 5322 + threadId]", size: "42.6 KB", acls: ["group:apache-dev:read"] },
      { name: "ponymail://lists.apache.org/security-review@lists.example.org/pm-2026-0092/attachments/1 (patch-review.pdf) [Attachment child + inherited ACL]", size: "186 KB", acls: ["group:security-reviewers:read"] },
      { name: "ponymail://lists.apache.org/dev@ponymail.apache.org/pm-2025-8831 (Archived message) [DELETE Tombstone / deleted=true]", size: "0 B", acls: ["group:apache-dev:read"] }
    ],
    logs: {
      scan: "PonyMailRepositoryConnector triggered in API mode. Loaded mailing-list directory from GET /api/preferences.json, applied list/domain filters, and probed GET /api/stats.json?since=<epoch>&quick=1 for changed lists...",
      claimCheck: "Fetched archive windows with bounded concurrency, request pacing and Retry-After backoff; split busy months into smaller date ranges. Retrieved raw RFC 5322 source (falling back to /api/email.json), parsed MIME and attachments with oc-mail-core, assigned canonical ponymail:// IDs, and mapped list visibility to OIS ACLs. Public-list ACLs require explicit configuration; unmapped private lists fail closed.",
      tika: "IngestionConsumer retrieved Pony Mail message and attachment claim-check streams. Apache Tika 4 extracted mail text and attached files, preserved mail.* and ponymail.* metadata, and published chunks to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer processed Pony Mail thread and attachment chunks, preserving computed mail.threadId and OIS read ACLs; published embeddings to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer indexed Pony Mail message content, thread metadata, permalinks and list ACLs in the selected destination; removed deleted=true archive messages with OIS DELETE tombstones."
    }
  },
  zammad: {
    files: [
      { name: "zammad://support.acme.com/tickets/4821/public (SSO SAML 2.0 signature validation failure) [Public Thread + saml-trace.log]", size: "18.6 KB", acls: ["group:zammad-group-Tier-2-Identity-Security:read", "user:claire.dupont@clientcorp.eu:read", "group:zammad-org-ClientCorp-Europe:read"] },
      { name: "zammad://support.acme.com/tickets/4821/internal (Internal Agent Notes & internal-runbook.txt) [Agent-Only ACL]", size: "9.4 KB", acls: ["group:zammad-group-Tier-2-Identity-Security:read"] },
      { name: "zammad://support.acme.com/kb/1/answers/78/en (Internal Incident Escalation Matrix) [KB permissions_effective]", size: "12.1 KB", acls: ["group:zammad-role-Security-Auditor:read"] }
    ],
    logs: {
      scan: "ZammadRepositoryConnector triggered. Authenticating to Zammad 7.2 REST API v1 at https://support.acme.com (Token auth, server Date watermark anchored). Running incremental search GET /api/v1/tickets/search?query=updated_at:[2026-11-18T10:00:00Z TO *]&sort_by=updated_at&order_by=asc and POST /api/v1/knowledge_bases/init...",
      claimCheck: "Crawler processed ticket pages on Java 25 Virtual Threads (StructuredTaskScope). Partitioned public customer replies vs. confidential internal agent notes (SPLIT_PUBLIC_AND_INTERNAL), streamed binary attachments via TempFileInputStream (skipping synthetic content-alternative HTML), evaluated CanBePublished KB timestamps and permissions_effective via ZammadSecurityMapper, and published OIS UPSERT & DELETE tombstones to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim-check streams. Parsed public/internal ticket threads, binary attachments (saml-trace.log, internal-runbook.txt), and localized KB HTML via Apache Tika 4 PipesForkParser, preserving zammad.* metadata, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed Zammad ticket, attachment, and KB chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension vectors stamped with isolated group, customer, shared-org, and KB-role ACLs; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted Zammad embeddings and Zero-Trust ACL SIDs into the vector destination; purged archived KB and removed internal-note DELETE tombstones so MCP Zero-Trust queries strictly isolate internal agent notes from customers."
    }
  },
  googledrive: {
    files: [
      { name: "googledrive://drives/0AO_SUPPORT/files/doc-reset (Password Reset Procedure.html) [Google Doc -> HTML Export]", size: "24.8 KB", acls: ["user:alice@example.com:write", "group:support@example.com:read"] },
      { name: "googledrive://drives/0AO_SUPPORT/files/pdf-manual (Hardware_Manual.pdf) [Binary ?alt=media + domain ACL]", size: "2.6 MB", acls: ["user:alice@example.com:read", "group:domain:example.com:read"] },
      { name: "googledrive://drives/0AO_SUPPORT/files/doc-archived-note (Legacy_Runbook.txt) [Cascading Folder Trash DELETE Tombstone]", size: "0 B", acls: ["user:alice@example.com:read"] }
    ],
    logs: {
      scan: "GoogleDriveRepositoryConnector triggered. Signed Service Account RS256 JWT (pure java.security, scope=drive.readonly, no Domain-Wide Delegation) and exchanged at https://oauth2.googleapis.com/token. Loaded Changes API startPageToken='100' from shared JDBC ControlPlaneStore (oc_setting) and called GET /drive/v3/changes?supportsAllDrives=true&includeItemsFromAllDrives=true&driveId=0AO_SUPPORT...",
      claimCheck: "Crawler processed Drive items on Java 25 Virtual Threads. Exported Google Docs as text/html (preserving headings) and Slides as text/plain via /export, excluded Sheets/Forms by default, skipped unchanged files via composite versionKey, recorded 100 MB Firmware_Archive_Huge.pdf as SKIPPED (errorCode=TOO_LARGE) in JobLedgerAccumulator, mapped fail-closed Drive permissions via GoogleDriveSecurityMapper (ignoring anyone-link by default), spooled bytes to TempFileInputStream, persisted newStartPageToken='104' in oc_setting, and published OIS UPSERT & cascading folder DELETE tombstones to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim-check streams. Parsed HTML Google Doc exports, Slides plain text, and PDF binaries via Apache Tika 4 PipesForkParser, preserving webViewLink, folder breadcrumbs, and googledrive_prop_* metadata, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed Google Drive chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension vectors stamped with user emails, Google Group emails, and domain:example.com principals; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted Google Drive embeddings, webViewLink citations, and fail-closed Zero-Trust ACLs into the vector destination; purged cascading folder trash tombstone (doc-archived-note) from the index."
    }
  },
  confluence: {
    files: [
      { name: "confluence://acme.atlassian.net/spaces/ENG/pages/100 (Architecture Root.html) [Storage XHTML -> HTML5 + info/expand Macros]", size: "18.4 KB", acls: ["user:alice@example.com:read", "group:engineering:read", "group:security:read"] },
      { name: "confluence://acme.atlassian.net/spaces/ENG/pages/100/attachments/att-pdf (architecture-spec.pdf) [Coupled Attachment + Inherited ACL & Tags]", size: "3.1 MB", acls: ["user:alice@example.com:read", "group:engineering:read", "group:security:read"] },
      { name: "confluence://acme.atlassian.net/spaces/ENG/pages/101 (Security Playbook.html) [Inherited Ancestor ∩ Page read Restriction]", size: "14.2 KB", acls: ["group:security:read"] },
      { name: "confluence://acme.atlassian.net/spaces/ENG/pages/100/attachments/att-legacy (Legacy_Spec.pdf) [Cascading Page Trash DELETE Tombstone]", size: "0 B", acls: ["group:engineering:read"] }
    ],
    logs: {
      scan: "ConfluenceRepositoryConnector triggered (deployment-type=cloud, auth-type=api_token). Loaded server-Date-anchored CQL watermark lastModifiedUtc='2026-11-22T00:00:00Z' from shared JDBC ControlPlaneStore (oc_setting). Queried GET /wiki/api/v2/spaces?keys=ENG,KB,SEC, resolved Cloud group UUIDs via /rest/api/group/by-id cache, and ran CQL delta GET /wiki/rest/api/content/search with 5-minute overlap window...",
      claimCheck: "Crawler processed Confluence pages, blog posts, and coupled attachments on Java 25 Virtual Threads. ConfluenceStorageConverter parsed body.storage XHTML via jsoup XML parser into semantic HTML5 (retaining info/expand/code macros and stripping toc/jira/pagetree boilerplate), skipped draft-labeled pages and image/png attachments, stripped Authorization on cross-origin Cloud CDN attachment download, recorded 100 MB oversized_dump.pdf as SKIPPED (errorCode=TOO_LARGE) in JobLedgerAccumulator, computed fail-closed Space View ∩ inherited ancestor/page read restrictions via ConfluenceSecurityMapper (ignoring anonymous PUB Space by default), persisted updated watermark in oc_setting, and published OIS UPSERT & cascading attachment DELETE tombstones to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim-check streams. Parsed clean HTML5 Confluence pages and coupled PDF binary attachments via Apache Tika 4 PipesForkParser, preserving clickable confluence.webUrl citations, ancestor breadcrumbs, multi-value label tags, and confluence_prop_* metadata, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed Confluence page and attachment chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension vectors stamped with user emails/accountIds and resolved Confluence group principals; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted Confluence embeddings, webUrl citations, and fail-closed Space ∩ page read ACLs into the vector destination; purged cascading attachment DELETE tombstone (att-legacy) so MCP Zero-Trust queries strictly isolate restricted Security Playbooks."
    }
  },
  'grpc-push': {
    files: [
      { name: "grpc://push-job-1/contracts/enterprise_msa_2026.pdf [Unary PushDocument / mTLS]", size: "3.8 MB", acls: ["group:legal-counsel:read", "user:alice.smith:write", "user:external-contractor:deny"] },
      { name: "grpc://push-job-1/architecture/zero_trust_rag_blueprint.md [BiDi StreamPush / Batch #14]", size: "42.5 KB", acls: ["group:cloud-architects:read", "role:security-auditor:read"] },
      { name: "grpc://push-job-1/legacy/deprecated_policy_v1.pdf [DELETE Tombstone / StreamBatch]", size: "0 B", acls: ["group:compliance:read"] }
    ],
    logs: {
      scan: "GrpcPushRepositoryConnector active in event-driven receiver mode on HTTP/2 port 9096 (Java 25 Virtual Threads, mTLS & Bearer Token AuthInterceptor enabled). Receiving Unary & Bi-Directional Protobuf v3 streams for job_id='1'...",
      claimCheck: "GrpcPushIngestionService validated PushDocumentRequest & PushAclEntry permissions. Offloaded 3.8 MB binary payload (> 256 KB threshold) to ClaimCheckStore (Apache Ozone ofs://), propagated W3C traceparent, recorded Lakehouse Parquet audit ledger entries, and published OIS UPSERT & DELETE tombstones to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim-check stream & inline Protobuf UTF-8 text. Parsed PDF binary via Apache Tika PipesForkParser, split into semantic token chunks, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed gRPC Push document chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension embeddings with Zero-Trust ACL SIDs; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted gRPC Push embeddings, source metadata (source_type=grpc-push), and Zero-Trust ACL SIDs into vector store; purged DELETE tombstone (deprecated_policy_v1.pdf) from index."
    }
  },
  doxis: {
    files: [
      { name: "contracts/MSA_Vendor_Enterprise_2026.pdf (UUID: 3f2a9c1e-5b7d / v1)", size: "2.1 MB", acls: ["ACME/Legal:read", "ACME/elena.weber:write", "ACME/restricted.user:deny"] },
      { name: "dossiers/HR_Dossier_Johann_Schmidt (Parent E-File: 9e8d7c6b) [ Akten ]", size: "1.4 MB", acls: ["ACME/HR-Managers:read", "ACME/johann.schmidt:read"] },
      { name: "invoices/INV-2026-0042.pdf (UUID: 8a1b2c3d-9f0e) [DELETE Tombstone]", size: "0 B", acls: ["ACME/Accounting:read"] }
    ],
    logs: {
      scan: "DoxisRepositoryConnector triggered. Connecting to Doxis 4 CSB REST API (contract 14.4.1) at http://csb:8080/restws/publicws/rest/api/v1 (Customer: ACME, Repository: DB1, Role: admins)...",
      claimCheck: "Crawler executed paged CQL search via Java 25 StructuredTaskScope in a single CSB session. Normalized typed descriptors (ObjectName, ObjectDate), merged parent e-file ACEs with document ACLs (Tenant Isolation: ACME/*), spooled binary payloads to TempFileInputStream, and published OIS UPSERT and DELETE tombstones with doxis:// URIs to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim references. Parsed primary binary content stream via Apache Tika PipesForkParser, extracted normalized descriptors, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed Doxis document chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension embeddings with stamped tenant isolation (ACME) and Zero-Trust SIDs; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted Doxis document embeddings, typed descriptor metadata, and tenant-isolated security SIDs into vector store; purged deleted tombstone (INV-2026-0042) from index."
    }
  },
  jackrabbit: {
    files: [
      { name: "jackrabbit://default/content/legal/msa-2026 (master_services_agreement.pdf) [nt:file / DavEx]", size: "2.8 MB", acls: ["group:legal:read", "user:elena.weber:read", "group:external-counsel:deny"] },
      { name: "jackrabbit://default/content/dam/reports/q4-audit (dam:Asset / Sling AEM profile)", size: "5.2 MB", acls: ["group:finance-auditors:read", "user:controller:read"] },
      { name: "jackrabbit://default/content/legal/obsolete-policy (DELETE Tombstone / reconcile-deletions)", size: "0 B", acls: ["group:compliance:read"] }
    ],
    logs: {
      scan: "JackrabbitRepositoryConnector triggered. Connected to http://jackrabbit:8080 over DavEx (workspace=default). Starting bounded JCR tree crawl at /content with excluded-path guards; query mode can use paged JCR-SQL2 or Sling/AEM QueryBuilder...",
      claimCheck: "Crawler traversed JCR nodes, streamed nt:file and dam:Asset binaries into ClaimCheckStore, extracted jcr_prop_* and dc:* metadata, and mapped inherited rep:policy/effective ACLs to OIS SecurityConfig. Unreadable or unsupported policies fail closed; incremental watermark and deletion reconciliation state are persisted in ControlPlaneStore.",
      tika: "IngestionConsumer retrieved Jackrabbit claim-check streams. Apache Tika 4 extracted PDF and Office text, preserved JCR metadata, split content into token chunks, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer processed Jackrabbit document chunks and generated 1024-dimension vectors with OIS read ACLs; published embeddings to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer stored Jackrabbit document chunks, JCR metadata, and fail-closed Zero-Trust ACLs in the selected vector destination; applied the reconciled DELETE tombstone to remove stale indexed content."
    }
  },
  cmis: {
    files: [
      { name: "specs/enterprise_cloud_architecture_2026.pdf (v2.0)", size: "5.4 MB", acls: ["group:cloud-architects:read", "admin:all"] },
      { name: "contracts/vendor_master_services_agreement.docx (v1.2)", size: "2.1 MB", acls: ["group:legal-counsel:read", "group:procurement:write"] },
      { name: "finance/q3_board_forecast_presentation.pptx (v1.0)", size: "14.7 MB", acls: ["group:executive-board:read"] }
    ],
    logs: {
      scan: "CmisRepositoryConnector triggered. Connecting to OASIS CMIS 1.1 Browser Binding at http://localhost:8080/alfresco/api/-default-/public/cmis/versions/1.1/browser (/Company Home)...",
      claimCheck: "Crawler traversed CMIS folder hierarchy via Java 25 Structured Task Scope. Extracted secondary types (cmis:secondaryObjectTypeIds), mapped ACEs to OIS permissions, downloaded content streams to Claim-Check store, and published IngestionMessages with cmis:// URIs to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim references. Extracted text, CMIS aspects, and version metadata (cmis:versionLabel, cmis:isLatestMajorVersion) via Apache Tika, published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed CMIS document chunks. Generated 1024-dimension embeddings via Ollama (mxbai-embed-large), published vectors to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted CMIS vectors, aspect metadata, and Zero-Trust ACL SIDs into target vector store."
    }
  },
  sharepoint: {
    files: [
      { name: "sharepoint://contoso.sharepoint.com,.../drives/b!drive123/items/01ABCDEF (Architecture-Decision-Record-012.pdf) [Graph /delta]", size: "482 KB", acls: ["user:alice@contoso.com:read", "group:dddd4444-eeee-5555-ffff-666666666666:read", "group:sharepoint-group:contoso.sharepoint.com,...:7:read"] },
      { name: "sharepoint://contoso.sharepoint.com,.../drives/b!drive123/items/01SPEC99 (Cloud_Security_Spec_2026.docx) [listItem/fields]", size: "2.4 MB", acls: ["user:bob@contoso.com:read", "group:aaaa9999-bbbb-8888-cccc-777777777777:read"] },
      { name: "sharepoint://contoso.sharepoint.com,.../drives/b!drive123/items/01OLD404 (Deprecated_Runbook_v1.pdf) [DELETE Tombstone]", size: "0 B", acls: ["group:dddd4444-eeee-5555-ffff-666666666666:read"] }
    ],
    logs: {
      scan: "SharePointRepositoryConnector triggered. Authenticated with Microsoft Entra ID via OAuth 2.0 client_credentials (scope: https://graph.microsoft.com/.default, User-Agent: ISV|OpenCrawling|OpenCrawling-SharePoint-Connector/1.0). Resolved site 'https://contoso.sharepoint.com/sites/Engineering' and walking GET /drives/{driveId}/root/delta...",
      claimCheck: "Crawler processed delta page via Java 25 StructuredTaskScope and shared Retry-After throttle gate. Streamed file bytes from pre-authenticated @microsoft.graph.downloadUrl (no Bearer token forwarded) to TempFileInputStream / ClaimCheckStore, extracted sharepoint_field_* listItem columns, mapped fail-closed Entra & siteGroup ACLs via SharePointSecurityMapper, persisted @odata.deltaLink, and published OIS UPSERT & DELETE tombstones to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim-check streams. Parsed PDF & DOCX binaries in isolated child JVMs via Apache Tika 4 PipesForkParser, preserved sharepoint_field_Department and sharepoint_field_Confidentiality metadata, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed SharePoint Online chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension vectors stamped with Entra user UPNs, group object GUIDs, and site-qualified SharePoint group IDs; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted SharePoint Online embeddings, sharepoint_field_* metadata, and Zero-Trust ACL principals into vector store; purged deleted delta tombstone (01OLD404) from index."
    }
  },
  mfiles: {
    files: [
      { name: "mfiles://C0B3B52E-.../objects/0/48192 (Global Vendor NDA - Final Signed.pdf) [SFD / v3]", size: "1.48 MB", acls: ["user:mfiles:user:12:read", "group:mfiles:group:5:read", "user:mfiles:user:9:deny"] },
      { name: "mfiles://C0B3B52E-.../objects/0/48193/files/11 (MSA_2026_Exhibit_A.docx) [MFD Child / parentId: 48193]", size: "920 KB", acls: ["group:mfiles:group:5:read"] },
      { name: "mfiles://C0B3B52E-.../objects/0/48150 [DELETE Tombstone / d=include]", size: "0 B", acls: ["group:mfiles:group:5:read"] }
    ],
    logs: {
      scan: "MFilesRepositoryConnector triggered. Authenticated against MFWS REST API (/server/authenticationtokens) for vault {C0B3B52E-6512-4BD8-8F2B-2A8E9A349201}. Executing class search with recursive last-modified time-window splitting (p21>= / p21<=) where MoreResults=true...",
      claimCheck: "Crawler enriched object batch via Java 25 StructuredTaskScope in a single MFWS session. Normalized typed MFDataType properties (mfiles_prop_*), intersected active ACL components fail-closed via MFilesSecurityMapper, spooled SFD & MFD files to TempFileInputStream / ClaimCheckStore, and published OIS UPSERT & DELETE tombstones to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer retrieved claim references. Extracted text via Apache Tika 4 PipesForkParser, preserved mfiles.parentId multi-file lineage and mfiles_prop_* metadata, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed M-Files chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension embeddings with Zero-Trust allow/deny rules; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted M-Files vectors, typed property metadata, and Zero-Trust ACLs into target vector store; purged deleted object tombstone (48150) and cleanly closed MFWS session (DELETE /session)."
    }
  },
  s3: {
    files: [
      { name: "public_dataset_images.tar.gz", size: "450 MB", acls: ["Everyone:Read"] },
      { name: "api_specifications_v2.json", size: "45 KB", acls: ["Everyone:Read"] }
    ],
    logs: {
      scan: "S3 Bucket Connector triggered. Listing objects in bucket 'opencrawling-public-docs'...",
      claimCheck: "Crawler generated storage claim check URI and sent IngestionMessage to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer read object stream. Extracted text, generated semantic chunks, sent ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer requested embeddings from Ollama for S3 content chunks, published vector tokens to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer saved vectors and public ACLs to vector store indices."
    }
  },
  jdbc: {
    files: [
      { name: "support_tickets (Row-ID: 10482) - 'SSO Auth Failure' [Tabular RAG]", size: "2.4 KB", acls: ["user:alice:read", "group:it_support:read", "tenant:acme_corp"] },
      { name: "customer_invoices (Row-ID: 88201 / invoice_88201.pdf) [BLOB Stream & Tika]", size: "1.8 MB", acls: ["group:finance_dept:read", "tenant:acme_corp"] },
      { name: "support_tickets (Row-ID: 10485) - 'Obsolete ticket' [DELETE Tombstone]", size: "0 B", acls: ["tenant:acme_corp"] }
    ],
    logs: {
      scan: "JdbcRepositoryConnector triggered. Connecting to PostgreSQL 17 (crm_production) via HikariCP pool. Inspecting schema metadata via DatabaseMetaData.getColumns() for table 'support_tickets'...",
      claimCheck: "Crawler scanned records via server-side cursors (fetchSize=1000) with Java 25 StructuredTaskScope. Streamed PDF BLOB column directly to ClaimCheckStore (Apache Ozone); generated Mustache narrative markdown for tabular rows; published OIS UPSERT and DELETE tombstones to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer received OIS payloads. Processed tabular narrative markdown into semantic chunks; extracted full text from binary invoice PDF via Apache Tika PipesForkParser; published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed JDBC chunks. Dispatched batches to local Ollama (mxbai-embed-large) generating 1024-dimension vectors with stamped tenant_id and ACL permissions; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer stored dense embeddings and collocated security SIDs into vector store; purged soft-deleted tombstone (Row: 10485) from index."
    }
  },
  filesystem: {
    files: [
      { name: "/data/docs/enterprise_rag_specification.pdf", size: "3.2 MB", acls: ["user:staff:read"] },
      { name: "/data/docs/quarterly_compliance_guide.docx", size: "1.5 MB", acls: ["group:compliance:read"] }
    ],
    logs: {
      scan: "FileSystemRepositoryConnector triggered. Recursively scanning directory '/data/docs' via Java 25 StructuredTaskScope...",
      claimCheck: "Crawler discovered files using Java NIO directory streams. Emitted RepositoryDocuments with file:// URIs to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer read files from local filesystem. Extracted text via Apache Tika, generated semantic chunks, published to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed chunks. Generated 1024-dimension embeddings via Ollama, published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted file embeddings and POSIX security ACL tokens to vector store."
    }
  },
  database: {
    files: [
      { name: "support_tickets (Row-ID: 10482) - 'SSO Auth Failure' [Tabular RAG]", size: "2.4 KB", acls: ["user:alice:read", "group:it_support:read", "tenant:acme_corp"] },
      { name: "customer_invoices (Row-ID: 88201 / invoice_88201.pdf) [BLOB Stream & Tika]", size: "1.8 MB", acls: ["group:finance_dept:read", "tenant:acme_corp"] }
    ],
    logs: {
      scan: "JdbcRepositoryConnector triggered. Scanning PostgreSQL CRM tables via server-side cursors...",
      claimCheck: "Crawler published row metadata, binary BLOB claim checks, and tombstones to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer mapped relational column contents, chunked record texts, sent ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer called local Ollama server, generated record embeddings, sent to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer saved embeddings, record primary keys, and tenant ACL SIDs to target vector store."
    }
  },
  iceberg: {
    files: [
      { name: "analytics.events / record-sha256:a3f7c1 (Parquet)", size: "2.1 KB", acls: ["public"] },
      { name: "analytics.events / record-sha256:b8d2e4 (Parquet)", size: "1.8 KB", acls: ["public"] },
      { name: "analytics.events / record-sha256:c0f9a5 (Parquet)", size: "3.2 KB", acls: ["public"] }
    ],
    logs: {
      scan: "IcebergRepositoryConnector triggered. Connecting to REST Catalog at http://iceberg-rest:8181, warehouse: s3://warehouse/. Loading table 'analytics.events'...",
      claimCheck: "Scan complete. Planned 3 Parquet file scan tasks via Structured Task Scope. Serialized Iceberg records to JSON RepositoryDocuments. Published IngestionMessages to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer received Iceberg JSON documents. Text extracted from JSON content, chunked into token segments, ChunkMessages published to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed Iceberg record chunks. Dispatched to Ollama (mxbai-embed-large) for 1024-dimension embedding. Published embedded vectors to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted Iceberg embeddings with iceberg:// URI metadata to pgvector (vector_store_1024)."
    }
  },
  flowable: {
    files: [
      { name: "invoice-process (ID: proc-88421 / INV-2026-001)", size: "1.2 KB", acls: ["public"] },
      { name: "onboarding-process (ID: proc-88422 / HR-2026-042)", size: "1.5 KB", acls: ["public"] },
      { name: "approval-process (ID: proc-88423 / APP-2026-109)", size: "0.9 KB", acls: ["public"] }
    ],
    logs: {
      scan: "FlowableRepositoryConnector triggered. Connecting to Flowable REST API at http://localhost:8080/flowable-rest/service (/history/historic-process-instances)...",
      claimCheck: "Fetched 3 historic process instances and resolved historical process variables via Structured Task Scope. Emitted RepositoryDocuments with flowable:// URIs to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer received Flowable process instances. Extracted BPMN variables (flowable_var_*), structured JSON payload, published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed Flowable process instance chunks. Generated 1024-dimension embeddings via Ollama model, published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer stored Flowable process embeddings, business keys, and BPMN variable metadata in pgvector."
    }
  },
  camunda: {
    files: [
      { name: "order-process (ID: proc-99821 / ORD-2026-999)", size: "1.1 KB", acls: ["public"] },
      { name: "loan-application (ID: proc-99822 / LN-2026-512)", size: "1.4 KB", acls: ["public"] },
      { name: "claim-settlement (ID: proc-99823 / CLM-2026-304)", size: "1.0 KB", acls: ["public"] }
    ],
    logs: {
      scan: "CamundaRepositoryConnector triggered. Connecting to Camunda REST API at http://localhost:8080/engine-rest (/history/process-instance)...",
      claimCheck: "Fetched 3 historic process instances and resolved historical process variables via Structured Task Scope. Emitted RepositoryDocuments with camunda:// URIs to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer received Camunda process instances. Extracted BPMN variables (camunda_var_*), structured JSON payload, published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed Camunda process instance chunks. Generated 1024-dimension embeddings via Ollama model, published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer stored Camunda process embeddings, business keys, and BPMN variable metadata in pgvector."
    }
  },
  ozone: {
    files: [
      { name: "s3://claims/financial_report_q2_2026.pdf", size: "48.5 MB", acls: ["Executive-Board:Read", "Finance-Dept:Read"] },
      { name: "ofs://s3v/claims/cad_architecture_spec.step", size: "120.2 MB", acls: ["Engineering-Lead:ReadWrite"] },
      { name: "s3://claims/legal_contract_archive.zip", size: "215.0 MB", acls: ["Legal-Counsel:Read"] }
    ],
    logs: {
      scan: "OzoneClaimCheckStore initialized connecting to Apache Ozone S3 Gateway (http://s3g:9878). Verifying s3v volume & claims bucket...",
      claimCheck: "Crawler offloaded multi-megabyte binary payloads to Apache Ozone (S3 Gateway). Published lightweight s3:// and ofs:// claim check URIs to Kafka 'opencrawling-ingestion'.",
      tika: "IngestionConsumer fetched content streams from Apache Ozone port 9878 via Claim Check URIs. Parsed binary with Apache Tika, generated 1024-token chunks, published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed Ozone document chunks. Dispatched batches to Ollama (mxbai-embed-large). Generated 1024-dim vectors, published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted Ozone embeddings and security ACL tokens to vector database."
    }
  },
  web: {
    files: [
      { name: "web:a8f3b1... (https://docs.opencrawling.org/getting-started.html) [Depth: 1, canonical: ok]", size: "45.2 KB", acls: ["public"] },
      { name: "web:c4d9e2... (https://docs.opencrawling.org/whitepaper-2026.pdf) [MIME: application/pdf]", size: "2.4 MB", acls: ["public"] },
      { name: "web:7e1a0b... (https://intranet.corp.internal/handbook.html) [SSRF Guard: allowlisted, Static ACL]", size: "88.1 KB", acls: ["group:engineering-staff:read"] }
    ],
    logs: {
      scan: "WebRepositoryConnector triggered on Java 25 Virtual Threads ('web-crawl-job-1'). Connecting to seed 'https://docs.opencrawling.org/' and initializing HostRegistry politeness gate (delay: 1000ms)...",
      claimCheck: "WebCrawler evaluated RFC 9309 robots.txt (crawler-commons) and discovered sitemaps. Validated target IPs via SsrfGuard (blocking RFC 1918 / loopback / cloud metadata 169.254.169.254 on all redirect hops), extracted links with Jsoup, and emitted reactive RepositoryDocument stream with backpressure demand.",
      tika: "IngestionConsumer received web documents. Parsed HTML, PDF, and Office streams in process-isolated Tika 4 PipesForkParser, normalized metadata (web_host, web_canonical_url, web_depth), and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed web chunks. Dispatched batches to Ollama (mxbai-embed-large) generating 1024-dimension vectors stamped with Zero-Trust security keys; published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted web page embeddings, canonical URLs, anchor text, and ACL keys into target vector store."
    }
  },
  stormcrawler: {
    files: [
      { name: "https://docs.opencrawling.org/architecture.html", size: "18.4 KB", acls: ["public"] },
      { name: "https://docs.opencrawling.org/api-reference.html", size: "32.1 KB", acls: ["public"] },
      { name: "https://docs.opencrawling.org/deprecated-page (HTTP 404 Tombstone)", size: "0 B", acls: ["public"] }
    ],
    logs: {
      scan: "StormCrawlerRepositoryConnector triggered. Connecting to Apache Storm Nimbus REST API at http://localhost:8080. Validating topology 'opencrawling-web-crawler'...",
      claimCheck: "StormCrawler topology workers processed crawl streams. OpenCrawlingBolt intercepted parsed HTML content and emitted OIS UPSERT payloads; HTTP 404 stream emitted DELETE tombstones.",
      tika: "IngestionConsumer received OIS payloads. Extracted canonical URLs, document titles, generated SHA-256 hashes, and published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed crawl chunks. Dispatched batches to Ollama (mxbai-embed-large) for 1024-dimension vector embeddings. Published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted web crawl vectors, canonical metadata, and purged HTTP 404 tombstones from vector store."
    }
  },
  alfresco: {
    files: [
      { name: "corporate_policy_2026.pdf (Node UUID: a1b2c3d4-001)", size: "4.2 MB", acls: ["GROUP_INTERNAL_STAFF:Read", "ROLE_ADMINISTRATOR:All"] },
      { name: "annual_report_financials.docx (Node UUID: a1b2c3d4-002)", size: "8.6 MB", acls: ["GROUP_FINANCE:ReadWrite", "ROLE_ADMINISTRATOR:All"] },
      { name: "quarterly_kpi_review.xlsx (Node UUID: a1b2c3d4-003)", size: "1.9 MB", acls: ["GROUP_MANAGEMENT:Read"] }
    ],
    logs: {
      scan: "AlfrescoRepositoryConnector triggered. Connecting to Alfresco Content Services REST API at http://localhost:8080/alfresco/api/-default-/public/alfresco/versions/1 (/nodes/-root-/children)...",
      claimCheck: "Crawler traversed node hierarchy via Structured Task Scope. Downloaded content streams to Claim-Check store, published IngestionMessages with alfresco:// URIs to 'opencrawling-ingestion'.",
      tika: "IngestionConsumer read claim references. Extracted text & metadata properties (cm:title, cm:description) via Apache Tika, published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed chunks. Generated 1024-dimension embeddings via Ollama (mxbai-embed-large), published to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted vectors and mapped Alfresco ACL authority SIDs into vector store index."
    }
  },
  aps: {
    files: [
      { name: "invoiceApproval (ID: proc-10042 / INV-2026-9041)", size: "1.4 KB", acls: ["group:finance-managers", "group:accounting"] },
      { name: "invoice_vendor_acme_spec.pdf (Task Attachment)", size: "2.8 MB", acls: ["group:finance-managers"] },
      { name: "vendorOnboarding (ID: proc-10043 / VND-2026-088)", size: "1.1 KB", acls: ["group:procurement-leads"] }
    ],
    logs: {
      scan: "ApsRepositoryConnector triggered. Connecting to Alfresco Process Services 26.2 REST API at http://localhost:8080/activiti-app/api/enterprise (/historic-process-instances/query)...",
      claimCheck: "Discovered active/historic workflow instances and attachments. Streamed raw binary attachments to Claim-Check store. Emitted OIS RepositoryDocuments with candidate group ACLs and aps:// URIs.",
      tika: "IngestionConsumer received APS process instances & workflow attachments. Extracted BPMN variables (aps_var_*), parsed attachment PDFs via Apache Tika, published ChunkMessages to 'opencrawling-chunks'.",
      ollama: "EmbeddingConsumer consumed APS workflow chunks. Dispatched batches to Ollama (mxbai-embed-large) for 1024-dimension embeddings, published vectors to 'opencrawling-embedded'.",
      vector: "VectorStoreWriterConsumer persisted APS workflow embeddings, business keys, BPMN variables, and candidate group ACLs into vector store."
    }
  }
};

function initSimulator() {
  const startBtn = document.getElementById('start-sim-btn');
  const clearBtn = document.getElementById('clear-sim-logs');
  const sourceSelect = document.getElementById('sim-source');
  const destSelect = document.getElementById('sim-destination');
  const logsContainer = document.getElementById('sim-logs');
  const statusDot = document.getElementById('sim-status-dot');
  const statusText = document.getElementById('sim-status-text');
  
  // Pipeline stations & pulses
  const stationSrc = document.getElementById('station-src');
  const stationKafka = document.getElementById('station-kafka');
  const stationTika = document.getElementById('station-tika');
  const stationEmbedSvc = document.getElementById('station-embed-svc');
  const stationVector = document.getElementById('station-vector');
  const embedScaleBadge = document.getElementById('embed-scale-badge');
  const embedScaleSelect = document.getElementById('sim-embed-scale');
  
  const pulse1 = document.getElementById('pulse-1');
  const pulse2 = document.getElementById('pulse-2');
  const pulse3 = document.getElementById('pulse-3');
  const pulse4 = document.getElementById('pulse-4');

  console.log("initSimulator: Initializing simulator components...");
  const elementsExist = !!startBtn && !!logsContainer && !!stationSrc && !!stationKafka && !!stationTika && !!stationEmbedSvc && !!stationVector && !!pulse1 && !!pulse2 && !!pulse3 && !!pulse4;
  console.log("initSimulator: Elements check:", {
    startBtn: !!startBtn,
    logsContainer: !!logsContainer,
    stationSrc: !!stationSrc,
    stationKafka: !!stationKafka,
    stationTika: !!stationTika,
    stationEmbedSvc: !!stationEmbedSvc,
    stationVector: !!stationVector,
    pulse1: !!pulse1,
    pulse2: !!pulse2,
    pulse3: !!pulse3,
    pulse4: !!pulse4
  });

  if (!elementsExist) {
    console.warn("initSimulator: Simulator elements not found on this page. Returning early.");
    return;
  }

  let isSimulating = false;

  startBtn.addEventListener('click', async () => {
    console.log("initSimulator: startBtn clicked. isSimulating:", isSimulating);
    if (isSimulating) return;
    isSimulating = true;
    
    // Reset Pipeline
    resetPipeline();
    
    const sourceKey = sourceSelect.value;
    const destName = destSelect.options[destSelect.selectedIndex].text;
    const destKey = destSelect.value;
    const simData = SIMULATOR_DATA[sourceKey];
    const embedReplicas = embedScaleSelect ? parseInt(embedScaleSelect.value, 10) : 1;

    // Update embed scale badge
    if (embedScaleBadge) embedScaleBadge.textContent = `\u00d7${embedReplicas}`;

    // Update Status to In Progress
    statusDot.className = "status-indicator active";
    statusText.textContent = "Ingesting Documents...";
    startBtn.disabled = true;
    startBtn.textContent = "Simulating Ingestion...";
    
    // Clear logs and print start message
    logsContainer.innerHTML = "";
    addLog(`[INFO] Starting ingestion job. Source: [${sourceKey.toUpperCase()}], Target Store: [${destName}]`, "info");
    if (destKey === 'doxis') {
      addLog(`[ARCHIVAL] Pipeline configured for Doxis 4 ECM Archival (DoxisStoreWriterConsumer reading 'opencrawling-documents' directly). ContentPlanner evaluates metadata before opening Claim-Check streams (LazyInputStream); text extraction and vector embedding are bypassed.`, "warn");
    } else if (destKey === 'jackrabbit') {
      addLog(`[MIGRATION] Pipeline configured for Jackrabbit/Oak JCR Archive Output. The archive writer consumes OIS document events directly; text chunking and embedding are bypassed.`, "warn");
    } else if (destKey === 'filesystem') {
      addLog(`[MIGRATION] Pipeline configured for File System Archive Output (FileSystemMigrationWriterConsumer reading 'opencrawling-documents' with 1 record/poll & 60m max.poll.interval.ms). Bit-for-bit atomic writes with SHA-256 verification and .ois.json sidecars; chunking and embedding are bypassed.`, "warn");
    } else if (destKey === 'ozone' || destKey === 's3' || destKey === 'alfresco') {
      const destLabel = destKey === 's3' ? 'Amazon S3' : (destKey === 'alfresco' ? 'Alfresco Content Services' : 'Apache Ozone');
      addLog(`[MIGRATION] Pipeline execution mode set to [MIGRATION] for ${destLabel}. Text extraction, narrativization, chunking, and embedding will be bypassed.`, "warn");
    } else if (embedReplicas > 1) {
      addLog(`[INFO] oc-embedding-service scaled to ${embedReplicas} replicas. Kafka will distribute partitions automatically.`, "info");
    }
    await sleep(800);

    // Step 1: Crawler Scan
    stationSrc.classList.add('active');
    addLog(`[PROCESS] Crawler: ${simData.logs.scan}`, "process");
    await sleep(1000);

    for (const file of simData.files) {
      addLog(`[INFO] Crawler: Found document '${file.name}' (${file.size})`, "info");
      addLog(`[SECURITY] Crawler: Extracted Access Control SIDs: [${file.acls.join(', ')}]`, "warn");
      await sleep(600);
      
      // Step 2: Pulse 1 - Crawler to Kafka
      pulse1.classList.add('active');
      await sleep(1000);
      pulse1.classList.remove('active');

      // Step 3: Kafka Ingestion Topic
      stationKafka.classList.add('active');
      addLog(`[KAFKA] ${simData.logs.claimCheck}`, "info");
      await sleep(1000);

      if (destKey === 'doxis') {
        addLog(`[ARCHIVAL] Direct DMS pipeline active: DoxisStoreWriterConsumer consuming 'opencrawling-documents' (group: opencrawling-doxis-writer), skipping Tika text extraction and embedding generation.`, "warn");
        await sleep(700);

        stationVector.classList.add('active');
        const isDeleteTombstone = file.name.includes('DELETE Tombstone') || file.size === '0 B';
        if (isDeleteTombstone) {
          addLog(`[PROCESS] DoxisOutputConnector (CSB REST 14.4.1): Resolved existing document via CQL lookup on external-id-attribute (ObjectNumber) and executed deletion tombstone (POST .../remove, delete-mode=LOGICAL).`, "process");
          await sleep(800);
          addLog(`[SUCCESS] Processed OIS DELETE tombstone for '${file.name}' in Doxis 4 ECM cleanly.`, "success");
        } else {
          addLog(`[PROCESS] ContentPlanner (strategy=AUTO): Inspected metadata only; selected multipart UPLOAD (<= 2 GiB) via LazyInputStream or zero-copy Blueline CONTENT_LINK for '${file.name}' (${file.size}).`, "process");
          await sleep(800);
          addLog(`[PROCESS] DoxisOutputConnector & DoxisRecordFiler: Uploaded content & typed descriptors (ObjectName, ObjectDate) to CSB REST v1, filed into e-file (Akte) via PRIMARY_PARENT, and passed read-back verify (GET .../versions?initializeRepresentations=true).`, "process");
          await sleep(800);
          addLog(`[SECURITY] DoxisAclMapper (Zero-Trust OIS): Mapped ACEs [${file.acls.join(', ')}] to CSB Document/Record permissions (VIEW_DOCUMENT_CONTENTS, grant-connector-user=true).`, "info");
          await sleep(700);
          addLog(`[SUCCESS] Archived '${file.name}' into Doxis 4 ECM with read-back verification and OIS ACLs (POST /logout on job completion).`, "success");
        }
        await sleep(1000);

        stationKafka.classList.remove('active');
        stationVector.classList.remove('active');
        await sleep(500);
        continue;
      }

      if (destKey === 'filesystem') {
        addLog(`[MIGRATION] Archive Output fast-path active (pipelineMode=migration). FileSystemMigrationWriterConsumer consuming 'opencrawling-documents' (group: opencrawling-filesystem-migration-group), bypassing chunking and vector embedding.`, "warn");
        await sleep(700);

        stationVector.classList.add('active');
        const isDeleteTombstone = file.name.includes('DELETE Tombstone') || file.size === '0 B';
        if (isDeleteTombstone) {
          addLog(`[PROCESS] FileSystemOutputConnector: Verified document ownership in .opencrawling/ index and moved target file + .ois.json sidecar to .opencrawling/trash/<timestamp>/ (tombstone-action=TRASH).`, "process");
          await sleep(800);
          addLog(`[SUCCESS] Processed OIS DELETE tombstone for '${file.name}' in File System archive cleanly.`, "success");
        } else {
          addLog(`[PROCESS] FileSystemLayout (path-strategy=HIERARCHICAL): Resolved OS-safe UTF-8 path (<=255 B) inside root-path '/mnt/archive/migration' (symlink confinement checked), passed min-free-bytes & skip-unchanged=CHECKSUM guards.`, "process");
          await sleep(800);
          addLog(`[PROCESS] FileSystemOutputConnector: Streamed '${file.name}' (${file.size}) outside path lock to '.oc-*.part' (1 MiB buffer), computed SHA-256 on the fly, fsynced, atomically moved into place with directory sync, and passed verify-mode=FULL read-back check.`, "process");
          await sleep(800);
          addLog(`[SECURITY] FileSystemAclApplier & OIS Sidecar: Applied file attributes and wrote finished-marker sidecar '${file.name}.ois.json' last with fail-closed ACLs [${file.acls.join(', ')}] and SHA-256 recorded in run ledger.`, "info");
          await sleep(700);
          addLog(`[SUCCESS] Archived '${file.name}' bit-for-bit with verified SHA-256 and Zero-Trust OIS sidecar into File System successfully.`, "success");
        }
        await sleep(1000);

        stationKafka.classList.remove('active');
        stationVector.classList.remove('active');
        await sleep(500);
        continue;
      }

      if (destKey === 'jackrabbit') {
        addLog(`[MIGRATION] Jackrabbit archive fast-path active (pipelineMode=migration). Preserving the original binary stream and applying the configured JCR path and conflict strategy.`, "warn");
        await sleep(700);

        stationVector.classList.add('active');
        const isDeleteTombstone = file.name.includes('DELETE Tombstone') || file.size === '0 B';
        if (isDeleteTombstone) {
          addLog(`[PROCESS] JackrabbitOutputConnector resolved the target JCR node from its canonical URI and applied tombstone-action=DELETE to the node and optional OIS sidecar.`, "process");
          await sleep(800);
          addLog(`[SUCCESS] Processed OIS DELETE tombstone for '${file.name}' in Jackrabbit/Oak cleanly.`, "success");
        } else {
          addLog(`[PROCESS] JackrabbitPathResolver created the target hierarchy under '/content/opencrawling' and streamed '${file.name}' (${file.size}) to the configured JCR node via DavEx/WebDAV or Sling.`, "process");
          await sleep(800);
          addLog(`[PROCESS] JackrabbitPropertyMapper applied typed OIS metadata and SHA-256; JackrabbitAclSynchronizer synced native ACEs with fail-closed policy.`, "process");
          await sleep(800);
          addLog(`[SUCCESS] Archived '${file.name}' in Jackrabbit/Oak with the selected conflict strategy and synchronized Zero-Trust ACLs.`, "success");
        }
        await sleep(1000);

        stationKafka.classList.remove('active');
        stationVector.classList.remove('active');
        await sleep(500);
        continue;
      }

      if (destKey === 'ozone' || destKey === 's3' || destKey === 'alfresco') {
        const destTitle = destKey === 's3' ? 'Amazon S3' : (destKey === 'alfresco' ? 'Alfresco Content Services' : 'Apache Ozone');
        const destUri = destKey === 's3' ? 's3://opencrawling-migration-bucket/...' : (destKey === 'alfresco' ? 'http://alfresco:8081/alfresco/api/-default-/public/alfresco/versions/1/nodes' : 'ofs://opencrawling/migration/...');
        // MIGRATION MODE FAST-PATH: Bypasses Tika Text Extraction & Embedding Service!
        addLog(`[MIGRATION] Migration Mode active (pipelineMode=migration). Bypassing Apache Tika text extraction, narrativization, chunking, and embedding generation.`, "warn");
        await sleep(700);

        stationVector.classList.add('active');
        if (destKey === 'alfresco') {
          addLog(`[PROCESS] Alfresco Migration Writer: Resolving hierarchical parent folder structure (cm:folder) and streaming pristine binary for '${file.name}' (${file.size}) bit-for-bit via REST API v1.`, "process");
          await sleep(900);
          addLog(`[SECURITY] Alfresco Authority Validator: Verified target users and groups via Java 25 StructuredTaskScope. Synchronized native locallySet ACEs [${file.acls.join(', ')}] with fallback to Consumer role. Missing authorities tracked in Gap Ledger.`, "info");
          await sleep(700);
          addLog(`[SUCCESS] Created cm:content node and synchronized Zero-Trust permissions in Alfresco Content Services successfully.`, "success");
        } else {
          addLog(`[PROCESS] ${destTitle} Migration Writer: Streaming pristine binary for '${file.name}' (${file.size}) bit-for-bit directly into ${destTitle} (${destUri}).`, "process");
          await sleep(900);
          addLog(`[SECURITY] ${destTitle} Migration Writer: Emitted Open Ingestion Standard (OIS) Zero-Trust metadata sidecar '${file.name}.ois.json' with cryptographic SHA-256 and SIDs: [${file.acls.join(', ')}].`, "info");
          await sleep(700);
          addLog(`[SUCCESS] Stored pristine binary and Zero-Trust OIS sidecar into ${destTitle} successfully.`, "success");
        }
        await sleep(1000);

        // Reset pipeline state for next document, leaving Crawler active
        stationKafka.classList.remove('active');
        stationVector.classList.remove('active');
        await sleep(500);
        continue;
      }

      // Step 4: Pulse 2 - Kafka to Ingestion (Tika)
      pulse2.classList.add('active');
      await sleep(1000);
      pulse2.classList.remove('active');

      // Step 5: Ingestion / Tika Extractor
      stationTika.classList.add('active');
      addLog(`[PROCESS] Ingestion Worker: ${simData.logs.tika}`, "process");
      await sleep(1200);

      // Step 6: Pulse 3 - Ingestion to Ollama worker
      pulse3.classList.add('active');
      await sleep(1000);
      pulse3.classList.remove('active');

      // Step 7: Embedding Service worker
      stationEmbedSvc.classList.add('active');
      addLog(`[PROCESS] oc-embedding-service (replica): ${simData.logs.ollama}`, "process");
      await sleep(1200);

      // Step 8: Pulse 4 - Embedding to Vector Store Writer
      pulse4.classList.add('active');
      await sleep(1000);
      pulse4.classList.remove('active');

      // Step 9: Vector Store Output
      stationVector.classList.add('active');
      let vectorLog = simData.logs.vector;
      if (destKey === 'hyland-cic') {
        vectorLog = "HylandCicOutputConnector resolved target HXP folder ('/Enterprise_Ingestion/Automated_Archive'), streamed multipart document upload with metadata properties to POST /api/content/documents (conflictResolution=create-version), and synchronized tenant-aware Zero-Trust security.";
      } else if (destKey === 'openarch') {
        vectorLog = "OpenArchStoreWriterConsumer buffered embedded chunks (parquetBatchThreshold), serialized 1024-dim vectors & provenance locations into SNAPPY Apache Parquet conforming to OpenArch 'embedding.avsc', uploaded blob via POST /api/upload, and synchronized SysFile + sys_acl permissions.";
      } else if (destKey === 'seatunnel') {
        vectorLog = "SeaTunnelStoreWriterConsumer published OIS embedded chunks to fan-out Kafka topic ('seatunnel-ois-in'); Apache SeaTunnel Zeta cluster orchestrated parallel streaming and fanned out data to downstream sinks (ClickHouse, Milvus, Iceberg).";
      } else if (destKey === 'luxir') {
        vectorLog = "LuxirStoreWriterConsumer indexed document chunks, 1024-dim dense embeddings, dynamic text fields (text_t), and Zero-Trust ACL attributes into Luxir collection via POST /collections/opencrawling/_update.";
      } else if (destKey === 'solr') {
        vectorLog = "SolrStoreWriterConsumer stored dense vectors, dynamic fields, and ACL tokens into Apache Solr 10 collection via SolrJ HTTP client.";
      } else if (destKey === 'elasticsearch') {
        vectorLog = "ElasticsearchStoreWriterConsumer indexed document chunks, 1024-dim dense_vector embeddings (HNSW / int8_hnsw), normalized security_read_keys, and Zero-Trust ACL attributes into Elasticsearch 8.x/9.x index ('enterprise_kb') via Elastic Java API Client (Rest5Client), and purged stale trailing chunks.";
      } else if (destKey === 'vespa') {
        vectorLog = "VespaWriterConsumer fed document chunks with tensor embeddings and ACL tokens to Vespa via vespa-feed-client.";
      } else if (destKey === 'qdrant') {
        vectorLog = "QdrantWriterConsumer persisted high-dimensional vectors and Zero-Trust payload ACL filters to Qdrant cluster via gRPC.";
      } else if (destKey === 'milvus') {
        vectorLog = "MilvusWriterConsumer inserted vectors, entity metadata, and security tokens into Milvus standalone collection.";
      } else if (destKey === 'iceberg') {
        vectorLog = "IcebergStoreWriterConsumer streamed document records, canonical metadata, and Zero-Trust ACL attributes into Apache Iceberg table ('enterprise_documents') over S3FileIO (MinIO/S3), dynamically evolved schema with new entity columns, and committed ACID Parquet snapshot.";
      }
      if (destKey === 'hyland-cic') {
        addLog(`[PROCESS] HXP Output Connector: ${vectorLog}`, "process");
        addLog(`[SUCCESS] Ingested, versioned, and archived document '${file.name}' into Hyland Content Innovation Cloud successfully.`, "success");
      } else if (destKey === 'iceberg') {
        addLog(`[PROCESS] Iceberg Lakehouse Writer: ${vectorLog}`, "process");
        addLog(`[SUCCESS] Ingested document '${file.name}' with Zero-Trust ACLs and evolved schema into Apache Iceberg table successfully.`, "success");
      } else {
        addLog(`[PROCESS] Vector Writer (${destName}): ${vectorLog}`, "process");
        addLog(`[SUCCESS] Stored document '${file.name}' with ACL credentials into ${destName} successfully.`, "success");
      }
      await sleep(1000);
      
      // Reset pipeline state for next document, leaving Crawler active
      stationKafka.classList.remove('active');
      stationTika.classList.remove('active');
      stationEmbedSvc.classList.remove('active');
      stationVector.classList.remove('active');
      await sleep(500);
    }

    // Finished Ingestion
    statusDot.className = "status-indicator success";
    statusText.textContent = "Job Complete";
    addLog(`[SUCCESS] Ingestion Job finished. All document events processed. Decoupled pipeline is idle.`, "success");
    
    // Reset buttons
    startBtn.disabled = false;
    startBtn.textContent = "Run Ingestion Job";
    isSimulating = false;
  });

  clearBtn.addEventListener('click', () => {
    if (isSimulating) return;
    logsContainer.innerHTML = `<p class="log-info">Console cleared. Select a source and click "Run Ingestion Job" to start...</p>`;
    resetPipeline();
    statusDot.className = "status-indicator";
    statusText.textContent = "Ready to run";
  });

  function addLog(message, type) {
    const p = document.createElement('p');
    p.className = `log-line log-${type}`;
    p.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
    logsContainer.appendChild(p);
    logsContainer.scrollTop = logsContainer.scrollHeight;
  }

  function resetPipeline() {
    stationSrc.classList.remove('active');
    stationKafka.classList.remove('active');
    stationTika.classList.remove('active');
    stationEmbedSvc.classList.remove('active');
    stationVector.classList.remove('active');
    pulse1.classList.remove('active');
    pulse2.classList.remove('active');
    pulse3.classList.remove('active');
    pulse4.classList.remove('active');
  }

  function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/* ==========================================
   4. Tabs Component (Quick Start)
   ========================================== */
function initTabs() {
  const tabs = document.querySelectorAll('.tab-btn');
  const panes = document.querySelectorAll('.tab-pane');

  if (tabs.length === 0 || panes.length === 0) return;

  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const targetTab = tab.getAttribute('data-tab');

      // Deactivate all tabs
      tabs.forEach(t => t.classList.remove('active'));
      // Hide all panes
      panes.forEach(p => p.classList.remove('active'));

      // Activate selected
      tab.classList.add('active');
      const activePane = document.getElementById(`tab-${targetTab}`);
      if (activePane) activePane.classList.add('active');
    });
  });
}

/* ==========================================
   5. Code Block Copy Buttons
   ========================================== */
function initCodeCopy() {
  const copyButtons = document.querySelectorAll('.copy-code-btn');

  copyButtons.forEach(button => {
    button.addEventListener('click', () => {
      const codeBlock = button.nextElementSibling.querySelector('code');
      if (!codeBlock) return;

      navigator.clipboard.writeText(codeBlock.textContent).then(() => {
        button.textContent = "Copied!";
        button.style.color = "var(--success-color)";
        button.style.borderColor = "var(--success-color)";
        
        setTimeout(() => {
          button.textContent = "Copy";
          button.style.color = "var(--text-muted)";
          button.style.borderColor = "rgba(255, 255, 255, 0.08)";
        }, 2000);
      }).catch(err => {
        console.error('Failed to copy text: ', err);
      });
    });
  });

  // Hero terminal copy button
  const heroCopyBtn = document.getElementById('hero-copy-btn');
  if (heroCopyBtn) {
    heroCopyBtn.addEventListener('click', () => {
      const runCmd = "curl -LO https://gitlab.com/opencrawling-group/opencrawling/-/raw/main/docker-compose-decoupled-dockerhub.yml && docker compose -f docker-compose-decoupled-dockerhub.yml up -d";
      navigator.clipboard.writeText(runCmd).then(() => {
        const textSpan = heroCopyBtn.querySelector('span');
        const origText = textSpan ? textSpan.textContent : "Copy";
        if (textSpan) textSpan.textContent = "Copied!";
        heroCopyBtn.style.color = "var(--success-color)";
        heroCopyBtn.style.borderColor = "var(--success-color)";
        
        setTimeout(() => {
          if (textSpan) textSpan.textContent = origText;
          heroCopyBtn.style.color = "var(--text-muted)";
          heroCopyBtn.style.borderColor = "rgba(255, 255, 255, 0.12)";
        }, 2000);
      }).catch(err => {
        console.error('Failed to copy text: ', err);
      });
    });
  }
}

/* ==========================================
   6. SVG Diagram Interactive Particles
   ========================================== */
function initSvgAnimation() {
  const p1 = document.getElementById('anim-particle-1');
  const p2 = document.getElementById('anim-particle-2');
  const p3 = document.getElementById('anim-particle-3');
  const pAgentic = document.getElementById('anim-particle-agentic');
  const pathAgentic = document.getElementById('path-agentic-loop');
  if (!p1 || !p2 || !p3) return;

  let startTime = null;
  
  function step(timestamp) {
    if (!startTime) startTime = timestamp;
    const progress = ((timestamp - startTime) % 3600) / 3600; // 3.6 seconds loop
    
    // Particle 1 (Violet) - Sources → Ingestion Core → Kafka
    if (progress < 0.18) {
      const segProgress = progress / 0.18;
      const x = 285 + (335 - 285) * segProgress;
      p1.setAttribute('cx', x);
      p1.setAttribute('cy', 230);
      p1.setAttribute('opacity', 1);
    } else if (progress >= 0.18 && progress < 0.28) {
      p1.setAttribute('opacity', 0); // inside Core (Tika extraction & splitting)
    } else if (progress >= 0.28 && progress < 0.46) {
      const segProgress = (progress - 0.28) / 0.18;
      const x = 475 + (525 - 475) * segProgress;
      p1.setAttribute('cx', x);
      p1.setAttribute('cy', 230);
      p1.setAttribute('opacity', 1);
    } else {
      p1.setAttribute('opacity', 0);
    }

    // Particle 3 (Amber) - Kafka → oc-embedding-service (up) → back to Kafka (down)
    if (progress >= 0.48 && progress < 0.63) {
      const segProgress = (progress - 0.48) / 0.15;
      const y = 175 - (175 - 125) * segProgress;
      p3.setAttribute('cx', 570);
      p3.setAttribute('cy', y);
      p3.setAttribute('opacity', 1);
    } else if (progress >= 0.63 && progress < 0.73) {
      p3.setAttribute('opacity', 0); // computing vectors in oc-embedding-service
    } else if (progress >= 0.73 && progress < 0.88) {
      const segProgress = (progress - 0.73) / 0.15;
      const y = 125 + (175 - 125) * segProgress;
      p3.setAttribute('cx', 630);
      p3.setAttribute('cy', y);
      p3.setAttribute('opacity', 1);
    } else {
      p3.setAttribute('opacity', 0);
    }

    // Particle 2 (Cyan) - Kafka → Vector Writer
    if (progress >= 0.88 && progress < 1.0) {
      const segProgress = (progress - 0.88) / 0.12;
      const x = 665 + (725 - 665) * segProgress;
      p2.setAttribute('cx', x);
      p2.setAttribute('cy', 230);
      p2.setAttribute('opacity', 1);
    } else {
      p2.setAttribute('opacity', 0);
    }

    // Particle 4 (Violet) - Agentic Ingestion Loop: Data Provider Agent → Ingestion Core
    if (pAgentic && pathAgentic) {
      try {
        const totalLen = pathAgentic.getTotalLength();
        if (progress >= 0.20 && progress < 0.60) {
          const segProgress = (progress - 0.20) / 0.40;
          const pt = pathAgentic.getPointAtLength(segProgress * totalLen);
          pAgentic.setAttribute('cx', pt.x);
          pAgentic.setAttribute('cy', pt.y);
          pAgentic.setAttribute('opacity', 1);
        } else {
          pAgentic.setAttribute('opacity', 0);
        }
      } catch (e) {
        pAgentic.setAttribute('opacity', 0);
      }
    }

    requestAnimationFrame(step);
  }

  requestAnimationFrame(step);
}

/* ==========================================
   7. Screenshot Slider / Carousel
   ========================================== */
function initSlider() {
  const slider = document.getElementById('screenshot-slider');
  const prevBtn = document.getElementById('slider-prev-btn');
  const nextBtn = document.getElementById('slider-next-btn');
  const dotsContainer = document.getElementById('slider-dots-container');
  
  if (!slider || !prevBtn || !nextBtn || !dotsContainer) return;
  
  const slides = slider.querySelectorAll('.slide');
  const dots = dotsContainer.querySelectorAll('.slider-dot');
  const slideCount = slides.length;
  let currentIndex = 0;
  let autoPlayTimer = null;
  
  function updateSlider() {
    slider.style.transform = `translateX(-${currentIndex * 100}%)`;
    
    slides.forEach((slide, idx) => {
      if (idx === currentIndex) {
        slide.classList.add('active');
      } else {
        slide.classList.remove('active');
      }
    });
    
    dots.forEach((dot, idx) => {
      if (idx === currentIndex) {
        dot.classList.add('active');
      } else {
        dot.classList.remove('active');
      }
    });
  }
  
  function nextSlide() {
    currentIndex = (currentIndex + 1) % slideCount;
    updateSlider();
  }
  
  function prevSlide() {
    currentIndex = (currentIndex - 1 + slideCount) % slideCount;
    updateSlider();
  }
  
  function selectSlide(index) {
    currentIndex = index;
    updateSlider();
  }
  
  nextBtn.addEventListener('click', () => {
    nextSlide();
    resetAutoPlay();
  });
  
  prevBtn.addEventListener('click', () => {
    prevSlide();
    resetAutoPlay();
  });
  
  dots.forEach(dot => {
    dot.addEventListener('click', (e) => {
      const index = parseInt(e.target.getAttribute('data-index'), 10);
      selectSlide(index);
      resetAutoPlay();
    });
  });
  
  function startAutoPlay() {
    autoPlayTimer = setInterval(nextSlide, 5000);
  }
  
  function resetAutoPlay() {
    clearInterval(autoPlayTimer);
    startAutoPlay();
  }
  
  startAutoPlay();
}

/* ==========================================
   Mobile Menu Management
   ========================================== */
function initMobileMenu() {
  const toggleBtn = document.getElementById('mobile-menu-toggle');
  const header = document.querySelector('.site-header');
  const headerContainer = header ? header.querySelector('.header-container') : null;
  const mainNav = header ? header.querySelector('.main-nav') : null;
  const navList = mainNav ? mainNav.querySelector('ul') : null;
  const navLinks = document.querySelectorAll('.main-nav a');
  
  if (!toggleBtn || !header) return;

  let lastCollapsedWidth = 0;

  function syncNavLayout(force = false) {
    if (!headerContainer || !mainNav || !navList) return;

    const currentWidth = headerContainer.clientWidth;
    const isCollapsed = header.classList.contains('nav-collapsed');

    // While collapsed, only remeasure when the header has grown (or on forced font-load check)
    if (isCollapsed && !force && currentWidth <= lastCollapsedWidth) {
      return;
    }

    const wasOpen = header.classList.contains('mobile-menu-open');
    header.classList.add('is-measuring');
    header.classList.remove('nav-collapsed');
    header.classList.add('nav-inline');

    const fits =
      headerContainer.scrollWidth <= headerContainer.clientWidth + 1 &&
      navList.scrollWidth <= mainNav.clientWidth + 1;

    if (!fits) {
      header.classList.remove('nav-inline');
      header.classList.add('nav-collapsed');
      lastCollapsedWidth = currentWidth;
      if (wasOpen) {
        header.classList.add('mobile-menu-open');
      }
    } else {
      lastCollapsedWidth = 0;
      if (wasOpen) {
        closeMenu();
      }
    }

    requestAnimationFrame(() => {
      header.classList.remove('is-measuring');
    });
  }
  
  toggleBtn.addEventListener('click', () => {
    const isOpen = header.classList.contains('mobile-menu-open');
    if (isOpen) {
      closeMenu();
    } else {
      openMenu();
    }
  });
  
  // Close menu when a link is clicked (important for anchor links on same page)
  navLinks.forEach(link => {
    link.addEventListener('click', () => {
      closeMenu();
    });
  });

  // Close menu on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && header.classList.contains('mobile-menu-open')) {
      closeMenu();
      toggleBtn.focus();
    }
  });
  
  // Dynamically collapse/expand based on actual rendered content width
  if (typeof ResizeObserver !== 'undefined' && headerContainer && navList) {
    const ro = new ResizeObserver(() => syncNavLayout());
    ro.observe(headerContainer);
    ro.observe(navList);
  } else {
    window.addEventListener('resize', () => syncNavLayout());
  }

  if (document.fonts && document.fonts.ready) {
    document.fonts.ready.then(() => syncNavLayout(true));
  }

  syncNavLayout(true);

  function openMenu() {
    header.classList.add('mobile-menu-open');
    document.body.classList.add('mobile-menu-active');
    document.documentElement.classList.add('mobile-menu-active');
    toggleBtn.setAttribute('aria-expanded', 'true');
  }

  function closeMenu() {
    header.classList.remove('mobile-menu-open');
    document.body.classList.remove('mobile-menu-active');
    document.documentElement.classList.remove('mobile-menu-active');
    toggleBtn.setAttribute('aria-expanded', 'false');
  }
}
