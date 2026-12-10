// 公开项目码；此文件不得放 API key 或下载密钥。
window.CONFIG = { LAB:'https://attention-lab-production.up.railway.app', PROJECT:'8XVEKV', VERSION:'v2', TEMPERATURE:0.3, MAX_TOKENS:1800, KEEP_TURNS:6, TIMEOUT_MS:100000 };

// 审核后扩展；历史 V2 评分不包含实时检索。仅检索意图命中时发送必要文献线索。
window.CONFIG.RUNTIME_VERSION = "v2-live";
window.CONFIG.LITERATURE = { ENABLED:true, SEARCH_TIMEOUT_MS:16000, FULLTEXT_TIMEOUT_MS:12000, MAX_RECORDS:3 };
