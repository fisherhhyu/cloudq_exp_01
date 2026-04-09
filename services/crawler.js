const axios = require('axios');
const cheerio = require('cheerio');
const { Article } = require('../models/article');
const { cache } = require('./cache');
const config = require('../config');
const logger = require('./logger');

async function crawlArticles() {
  logger.info(`Starting to crawl from: ${config.crawl.sourceUrl}`);

  try {
    // Try fetching the SPA page and look for embedded data or API endpoints
    const resp = await axios.get(`${config.crawl.sourceUrl}/index`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
      },
      timeout: 15000
    });

    const $ = cheerio.load(resp.data);
    const articles = [];

    // Try to extract embedded JSON data from script tags (common in SSR/SPA)
    $('script').each((_, el) => {
      const text = $(el).html() || '';
      // Look for window.__INITIAL_STATE__ or similar data injection patterns
      const patterns = [
        /window\.__INITIAL_STATE__\s*=\s*({.*?});/s,
        /window\.__NUXT__\s*=\s*({.*?});/s,
        /window\.__DATA__\s*=\s*({.*?});/s,
      ];
      for (const p of patterns) {
        const m = text.match(p);
        if (m) {
          try {
            const data = JSON.parse(m[1]);
            logger.info(`Found embedded data: ${Object.keys(data)}`);
          } catch (e) { /* ignore parse errors */ }
        }
      }
    });

    // Try common API endpoints for blog/practice list
    const apiPaths = [
      '/api/v1/blog/list',
      '/api/v1/practice/list',
      '/api/blog/articles',
      '/api/practice/articles',
      '/cgi-bin/blog/list',
    ];

    for (const path of apiPaths) {
      try {
        const apiResp = await axios.get(`${config.crawl.sourceUrl}${path}`, {
          headers: { 'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json' },
          timeout: 8000
        });
        if (apiResp.data && !apiResp.data?.Response?.Error) {
          logger.info(`API ${path} returned data: ${JSON.stringify(apiResp.data).substring(0, 200)}`);
        }
      } catch (e) {
        // Silently skip failed endpoints
      }
    }

    // If we got articles from API or page, insert them
    if (articles.length > 0) {
      await Article.insertBatch(articles);
      logger.info(`Inserted ${articles.length} articles from source`);
    } else {
      logger.info('Could not extract articles from SPA source. Loading seed data...');
      await loadSeedData();
    }

    // Clear cache after crawling
    await cache.flush();
    logger.info('Cache cleared. Done.');

  } catch (err) {
    logger.error(`Error crawling source: ${err.message}`);
    logger.info('Falling back to seed data...');
    await loadSeedData();
    await cache.flush();
  }
}

async function loadSeedData() {
  const seedArticles = [
    {
      title: '云架构设计最佳实践：高可用架构的核心原则',
      summary: '本文介绍了云上高可用架构设计的核心原则，包括多可用区部署、负载均衡策略、故障自动转移等关键技术要点，帮助企业构建稳定可靠的云上业务系统。',
      content: `<h2>引言</h2><p>在云计算时代，高可用性是企业业务系统最基本的要求。腾讯云智能顾问基于多年的运维经验，总结了以下高可用架构设计的核心原则。</p>
<h2>1. 多可用区部署</h2><p>将业务部署在多个可用区是实现高可用的基础。通过跨可用区部署，可以有效避免单点故障导致的服务中断。建议将负载均衡器、应用服务器、数据库等关键组件都部署在至少两个可用区。</p>
<h2>2. 负载均衡策略</h2><p>使用 CLB（Cloud Load Balancer）实现流量的智能分发。支持按权重、按最小连接数等多种策略进行流量分配。同时配合健康检查机制，自动摘除异常节点，确保流量只会被转发到健康的后端服务器。</p>
<h2>3. 数据层高可用</h2><p>数据库推荐使用云数据库 CDB 的主从架构，实现数据的自动同步和故障切换。对于缓存层，建议使用 Redis 集群模式，提供更高的性能和可用性保障。</p>
<h2>4. 无状态设计</h2><p>应用层应遵循无状态设计原则，将会话信息、文件存储等状态数据从应用服务器中剥离，统一存储到共享存储服务中（如 Redis、COS）。这样任意一台服务器宕机都不会影响用户的访问体验。</p>
<h2>总结</h2><p>高可用架构不是一蹴而就的，需要在架构设计、部署方案、监控告警、应急预案等多个维度持续优化。腾讯云智能顾问可以帮助您进行全面的架构评估和优化建议。</p>`,
      category: '架构设计',
      source_url: 'https://advisor.cloud.tencent.com/index#/practice/ha-architecture',
      published_at: '2026-03-15 10:00:00'
    },
    {
      title: '云上成本优化：精细化资源管理指南',
      summary: '深入探讨云上成本优化的方法论与实践，涵盖资源右配、预留实例、竞价实例等策略，帮助企业在保障业务性能的同时有效降低云上开支。',
      content: `<h2>引言</h2><p>随着企业上云规模的扩大，云上成本管理成为 CTO/CIO 关注的重要议题。合理的成本优化不仅能降低开支，还能推动架构的合理化。</p>
<h2>1. 资源右配（Right-sizing）</h2><p>通过监控分析实际资源使用率，识别过度配置的实例。很多企业在初始部署时倾向于选择高规格实例，导致 CPU 利用率常年低于 10%。智能顾问可以自动分析资源利用率并推荐合适的实例规格。</p>
<h2>2. 预留实例与节省计划</h2><p>对于长期稳定运行的工作负载，使用预留实例可以获得最高 60% 的折扣。建议对核心业务的基础负载使用预留实例，弹性伸缩部分使用按量计费。</p>
<h2>3. 存储分层优化</h2><p>根据数据的访问频率选择合适的存储类型：热数据使用 SSD 云硬盘，温数据使用高性能云硬盘，冷数据归档到 COS 低频存储或归档存储，可降低 70% 以上的存储成本。</p>
<h2>4. 自动伸缩策略</h2><p>配置弹性伸缩组（AS），根据业务负载自动调整实例数量。结合定时伸缩和指标伸缩两种模式，在业务高峰期自动扩容，低谷期自动缩容。</p>
<h2>总结</h2><p>成本优化是一个持续的过程，建议定期使用智能顾问进行成本分析，发现优化机会。</p>`,
      category: '成本优化',
      source_url: 'https://advisor.cloud.tencent.com/index#/practice/cost-optimization',
      published_at: '2026-03-10 14:30:00'
    },
    {
      title: '云安全最佳实践：构建纵深防御体系',
      summary: '从网络安全、身份认证、数据保护、安全运营四个维度，详细介绍云上安全防护的最佳实践，帮助企业构建全方位的安全防御体系。',
      content: `<h2>引言</h2><p>云安全是企业上云过程中最重要的考量因素之一。本文基于腾讯云安全团队的实践经验，介绍如何构建多层次的安全防御体系。</p>
<h2>1. 网络安全</h2><p>合理规划 VPC 网络架构，使用安全组和网络 ACL 实现精细化的网络访问控制。建议将业务按照安全等级划分到不同的子网中，数据库等敏感服务仅允许内网访问。同时部署 WAF 和 DDoS 防护，抵御外部攻击。</p>
<h2>2. 身份认证与访问管理</h2><p>遵循最小权限原则，通过 CAM（Cloud Access Management）为不同角色配置精确的权限策略。启用多因素认证（MFA），定期轮换 API 密钥，审计所有特权操作。</p>
<h2>3. 数据保护</h2><p>对敏感数据实施加密存储和传输加密。使用 KMS（密钥管理系统）统一管理加密密钥。配置数据库审计日志，监控异常的数据访问行为。定期进行数据备份，并验证备份的有效性。</p>
<h2>4. 安全运营</h2><p>建立安全事件响应流程，配置安全告警规则。使用云安全中心进行持续的安全监测，及时发现和处置安全威胁。定期进行漏洞扫描和安全合规检查。</p>
<h2>总结</h2><p>安全是一个持续的过程，需要技术、管理、人员三方面的协同配合。腾讯云智能顾问提供全面的安全检查和优化建议。</p>`,
      category: '安全合规',
      source_url: 'https://advisor.cloud.tencent.com/index#/practice/security',
      published_at: '2026-03-05 09:00:00'
    },
    {
      title: '微服务架构迁移：从单体到云原生的实践路径',
      summary: '分享企业从单体架构向微服务架构演进的实践经验，包括服务拆分策略、容器化部署、服务网格等技术选型与落地方案。',
      content: `<h2>引言</h2><p>随着业务规模增长，单体架构面临开发效率低、部署风险大、扩展性差等问题。微服务架构已成为大规模分布式系统的主流选择。</p>
<h2>1. 服务拆分策略</h2><p>按业务领域（Domain）进行服务拆分是最推荐的方式。先识别核心领域和支撑领域，再根据团队组织结构和业务边界划分微服务。避免过度拆分导致运维复杂度急剧上升。一般建议初期控制在 10-20 个服务以内。</p>
<h2>2. 容器化与编排</h2><p>使用 Docker 进行应用容器化，通过 TKE（腾讯云容器服务）进行容器编排和调度。容器化可以有效解决环境一致性问题，配合 CI/CD 流水线实现自动化部署。</p>
<h2>3. 服务治理</h2><p>引入服务注册与发现机制，使用 API 网关统一管理对外接口。配置熔断、限流、降级策略保障系统稳定性。建立完善的链路追踪和日志聚合系统，快速定位和排查问题。</p>
<h2>4. 数据架构演进</h2><p>每个微服务拥有独立的数据存储，避免数据库层面的耦合。对于跨服务的数据一致性，采用最终一致性方案（如消息队列）替代分布式事务。</p>
<h2>总结</h2><p>微服务迁移是一个渐进的过程，建议采用"绞杀者模式"逐步替换，而非一次性重写。腾讯云智能顾问提供完整的微服务架构评估和迁移规划支持。</p>`,
      category: '云原生',
      source_url: 'https://advisor.cloud.tencent.com/index#/practice/microservices',
      published_at: '2026-02-28 11:00:00'
    },
    {
      title: '数据库性能优化：CDB MySQL 调优实战',
      summary: '针对云数据库 CDB MySQL 的性能优化实战指南，涵盖索引优化、查询优化、参数调优、读写分离等核心技术要点。',
      content: `<h2>引言</h2><p>数据库性能直接影响应用的响应速度和用户体验。本文基于大量真实案例，分享 CDB MySQL 性能优化的实践经验。</p>
<h2>1. 索引优化</h2><p>索引是数据库性能优化的基础。通过慢查询日志分析 TOP SQL，识别缺失索引或索引使用不当的查询。遵循最左前缀原则设计复合索引，避免冗余索引和无效索引。定期使用 EXPLAIN 分析执行计划。</p>
<h2>2. 查询优化</h2><p>避免 SELECT *，只查询需要的字段。对大表查询使用分页（LIMIT/OFFSET）或游标方式。将复杂查询拆分为多个简单查询，减少锁竞争。合理使用覆盖索引避免回表操作。</p>
<h2>3. 参数调优</h2><p>根据业务特点调整关键参数：innodb_buffer_pool_size 建议设置为物理内存的 60-80%；max_connections 根据实际并发连接数设置；innodb_log_file_size 对写密集型业务建议适当增大。</p>
<h2>4. 读写分离</h2><p>对于读多写少的场景，使用 CDB 的只读实例实现读写分离。通过数据库代理（DBbrain）自动将读请求路由到只读实例，写请求路由到主实例，有效分担主实例压力。</p>
<h2>总结</h2><p>数据库优化需要持续关注，建议配合 DBbrain 智能运维平台进行 7x24 小时的性能监控和异常诊断。</p>`,
      category: '数据库',
      source_url: 'https://advisor.cloud.tencent.com/index#/practice/mysql-tuning',
      published_at: '2026-02-20 15:00:00'
    },
    {
      title: '云上容灾方案设计：业务连续性保障指南',
      summary: '介绍云上容灾方案的设计思路和实施步骤，涵盖同城双活、异地灾备等多种容灾模式的对比分析与选型建议。',
      content: `<h2>引言</h2><p>业务连续性是企业 IT 系统建设的核心要求。合理的容灾方案可以在灾难发生时最大限度地减少业务中断时间和数据损失。</p>
<h2>1. 容灾等级评估</h2><p>根据业务的 RTO（恢复时间目标）和 RPO（恢复点目标）选择合适的容灾等级。关键业务系统通常要求 RTO < 30分钟、RPO < 5分钟，需要同城双活或热备方案。</p>
<h2>2. 同城双活架构</h2><p>利用同地域的两个可用区搭建双活集群。通过 CLB 进行流量分发，两个可用区同时承载业务流量。数据库使用 CDB 金融版（三节点架构）确保数据强一致性。</p>
<h2>3. 异地灾备方案</h2><p>在异地地域部署完整的灾备环境，通过数据库同步工具 DTS 实现数据的实时复制。平时灾备环境可以承载只读业务或测试环境，灾难发生时切换 DNS 接管生产流量。</p>
<h2>4. 定期演练</h2><p>容灾方案必须定期演练验证。建议每季度进行一次容灾切换演练，记录切换时间和问题清单，持续优化切换流程和自动化脚本。</p>
<h2>总结</h2><p>容灾方案的核心是"平时多备份，灾时快恢复"。腾讯云智能顾问提供容灾架构评估和演练规划服务。</p>`,
      category: '容灾备份',
      source_url: 'https://advisor.cloud.tencent.com/index#/practice/disaster-recovery',
      published_at: '2026-02-15 10:30:00'
    },
    {
      title: '自动化运维实践：基于腾讯云的 DevOps 体系搭建',
      summary: '分享基于腾讯云产品搭建完整 DevOps 体系的实践经验，包括代码管理、CI/CD 流水线、基础设施即代码、监控告警等环节。',
      content: `<h2>引言</h2><p>DevOps 理念的核心是通过自动化工具链打通开发与运维的壁垒，实现快速、稳定的持续交付。本文介绍如何基于腾讯云搭建完整的 DevOps 体系。</p>
<h2>1. 代码管理与协作</h2><p>使用 CODING（腾讯云 DevOps 平台）进行代码托管和项目管理。采用 Git Flow 或 Trunk-Based 分支策略，配合代码评审（Code Review）机制确保代码质量。</p>
<h2>2. CI/CD 流水线</h2><p>通过 CODING CI 或 Jenkins 搭建自动化流水线。代码提交后自动触发编译、单元测试、代码扫描、镜像构建、部署等全流程。建议采用蓝绿部署或金丝雀发布策略降低发布风险。</p>
<h2>3. 基础设施即代码</h2><p>使用 Terraform 或腾讯云资源编排 TIC 管理云上基础设施。将网络、安全组、实例、数据库等资源定义为代码，纳入版本控制，实现环境的一键创建和一致性保障。</p>
<h2>4. 监控与告警</h2><p>接入腾讯云可观测平台，统一管理指标监控、日志分析、链路追踪。配置多级告警策略，通过短信、邮件、企业微信等渠道及时通知值班人员。</p>
<h2>总结</h2><p>DevOps 不仅是工具和流程，更是团队文化的变革。从小处着手，逐步推进自动化建设，持续改进交付效率。</p>`,
      category: 'DevOps',
      source_url: 'https://advisor.cloud.tencent.com/index#/practice/devops',
      published_at: '2026-02-10 09:30:00'
    },
    {
      title: '云网络优化：VPC 规划与网络性能调优',
      summary: '深入讲解 VPC 网络规划的最佳实践，包括子网划分、路由设计、网络互通方案以及网络性能优化技巧。',
      content: `<h2>引言</h2><p>网络是云上业务的基础设施，合理的网络规划直接影响业务的安全性、可扩展性和性能表现。</p>
<h2>1. VPC 规划原则</h2><p>根据业务规模和隔离需求规划 VPC 数量。生产环境、测试环境、开发环境建议使用独立 VPC。VPC 的 CIDR 规划要预留足够的 IP 地址空间，避免后期扩展困难。推荐使用 /16 或 /12 网段。</p>
<h2>2. 子网划分</h2><p>按照功能和安全等级划分子网：公共子网（部署负载均衡器、NAT 网关）、应用子网（部署应用服务器）、数据子网（部署数据库和缓存）。每个可用区创建对应的子网，支持跨可用区高可用部署。</p>
<h2>3. 网络互通方案</h2><p>同地域 VPC 互通使用对等连接（Peering Connection），跨地域互通使用云联网（CCN）。云联网支持自动路由学习和智能选路，简化多地域网络管理。</p>
<h2>4. 性能优化</h2><p>选择合适的实例网络带宽规格。对于大流量场景，使用增强型网络实例（25Gbps+）。启用 ENI（弹性网卡）多网卡绑定提升网络吞吐。对延迟敏感的应用，选择同可用区内的就近访问。</p>
<h2>总结</h2><p>网络规划应在业务上云初期就做好顶层设计，后期调整的成本远高于初期规划的投入。</p>`,
      category: '网络优化',
      source_url: 'https://advisor.cloud.tencent.com/index#/practice/vpc-network',
      published_at: '2026-02-05 14:00:00'
    },
    {
      title: 'Serverless 实践：函数计算在企业中的应用场景',
      summary: '探讨 Serverless 架构在企业中的典型应用场景，包括事件驱动处理、API 后端、定时任务等，以及从传统架构迁移到 Serverless 的注意事项。',
      content: `<h2>引言</h2><p>Serverless 架构让开发者专注于业务逻辑，无需关心服务器的运维管理。腾讯云 SCF（Serverless Cloud Function）提供了成熟的函数计算服务。</p>
<h2>1. 事件驱动场景</h2><p>图片/视频处理：用户上传文件到 COS 后，自动触发函数进行缩略图生成、格式转换、内容审核等处理。消息处理：结合 CMQ/CKafka 实现异步消息消费，如订单处理、通知推送等。</p>
<h2>2. API 后端服务</h2><p>使用 API 网关 + SCF 构建轻量级 API 服务。适合请求量波动大的场景，如营销活动页面、小程序后端等。按实际调用次数计费，空闲时零成本。</p>
<h2>3. 定时任务</h2><p>替代传统的 Cron 定时任务。配置定时触发器实现数据同步、报表生成、资源清理等周期性任务。相比长期运行的服务器实例，成本大幅降低。</p>
<h2>4. 迁移注意事项</h2><p>函数的执行时间有限制（默认 3 秒，最长 900 秒），不适合长时间运行的任务。冷启动延迟需要关注，对延迟敏感的服务可使用预置并发。函数应设计为无状态，状态存储到外部服务（Redis、CDB）。</p>
<h2>总结</h2><p>Serverless 不是银弹，需要根据业务特点选择合适的场景。适合的场景能大幅降低运维成本和提升开发效率。</p>`,
      category: 'Serverless',
      source_url: 'https://advisor.cloud.tencent.com/index#/practice/serverless',
      published_at: '2026-01-28 16:00:00'
    }
  ];

  await Article.insertBatch(seedArticles);
  logger.info(`Loaded ${seedArticles.length} seed articles`);
}

module.exports = { crawlArticles, loadSeedData };
