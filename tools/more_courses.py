import json, hashlib
from collections import Counter

b = json.load(open('data/base.json', encoding='utf-8'))
w = json.load(open('data/works.json', encoding='utf-8'))

def h(s, i=0):
    return int(hashlib.md5((str(s) + str(i)).encode()).hexdigest(), 16)

# 每族 6 门课程名
POOL = {
 '计算机软件': ['程序设计基础', '数据结构与算法', 'Web 应用开发', '数据库原理与应用', '软件工程方法', '操作系统原理'],
 '电子信息': ['电路分析基础', '模拟电子技术', '数字电子技术', '单片机原理与应用', '信号与系统', '嵌入式系统设计'],
 '机械自动化': ['机械制图与 CAD', '机械设计基础', '电气控制与 PLC', '液压与气动技术', '机械制造工艺', '工业机器人技术'],
 '材料化工': ['材料科学基础', '化工原理', '材料成型工艺', '表面处理技术', '材料分析方法', '化工工艺设计'],
 '食品环境': ['食品化学', '食品分析与检验', '环境监测技术', '生态修复工程', '食品工艺学', '环境工程原理'],
 '设计艺术': ['设计基础', '版式设计', '品牌形象设计', '数字图形表现', '设计心理学', '综合设计实践'],
 '传媒影视': ['视听语言', '影视剪辑', '摄影摄像', '新媒体内容运营', '影视特效合成', '节目策划与制作'],
 '金融会计': ['基础会计', '财务管理', '金融学基础', '财务报表分析', '税法实务', '审计学原理'],
 '工商管理': ['管理学基础', '市场营销', '供应链管理', '电子商务运营', '组织行为学', '商务数据分析'],
 '旅游会展': ['旅游学概论', '酒店服务管理', '会展策划', '服务礼仪', '旅游市场营销', '研学旅行设计'],
 '外语外贸': ['综合英语', '商务英语函电', '翻译理论与实践', '跨文化交际', '国际贸易实务', '跨境电商运营'],
 '教育心理': ['教育学基础', '发展心理学', '课程与教学论', '社会工作实务', '教育研究方法', '班级管理'],
 '医护康复': ['基础护理学', '康复评定技术', '药理学基础', '健康评估', '临床护理实务', '康复治疗技术'],
 '法政公共': ['法理学', '民法总论', '合同法实务', '法律文书写作', '行政法原理', '案例分析方法'],
}
COL = {'计算机软件': '计算机学院', '电子信息': '电子信息学院', '机械自动化': '机电工程学院',
       '材料化工': '材料与化工学院', '食品环境': '食品与环境学院', '设计艺术': '艺术设计学院',
       '传媒影视': '传媒学院', '金融会计': '财经学院', '工商管理': '商学院',
       '旅游会展': '旅游学院', '外语外贸': '外国语学院', '教育心理': '教育学院',
       '医护康复': '健康学院', '法政公共': '人文学院'}
CO = {'计算机软件': ['COM07', 'COM10', 'COM01'], '电子信息': ['COM17', 'COM11', 'COM18'],
      '机械自动化': ['COM14', 'COM17', 'COM04'], '材料化工': ['COM11', 'COM17', 'COM04'],
      '食品环境': ['COM20', 'COM04', 'COM17'], '设计艺术': ['COM12', 'COM02', 'COM03'],
      '传媒影视': ['COM13', 'COM03', 'COM19'], '金融会计': ['COM10', 'COM20', 'COM01'],
      '工商管理': ['COM10', 'COM01', 'COM20'], '旅游会展': ['COM19', 'COM03', 'COM20'],
      '外语外贸': ['COM20', 'COM19', 'COM10'], '教育心理': ['COM20', 'COM06', 'COM03'],
      '医护康复': ['COM20', 'COM17', 'COM04'], '法政公共': ['COM07', 'COM10', 'COM16']}

TARGET = 5
existing = {}
for c in b['courses']:
    ns = c.get('majors') or []
    if len(ns) == 1:
        existing.setdefault((c.get('schoolId'), ns[0]), []).append(c)

maxc = max(int(''.join(ch for ch in c['id'] if ch.isdigit()) or 0) for c in b['courses'])
used = {c['id'] for c in b['courses']}
added = 0
for m in b['majors']:
    key = (m['schoolId'], m['name'])
    have = existing.get(key, [])
    fam = m.get('family') or '计算机软件'
    pool = POOL.get(fam, POOL['计算机软件'])
    names = [c['name'] for c in have]
    need = TARGET - len(have)
    if need <= 0:
        continue
    start = h(m['id'], 5) % len(pool)
    rotated = pool[start:] + pool[:start]
    for nm in rotated:
        if need <= 0:
            break
        if nm in names:
            continue
        maxc += 1
        while 'C%d' % maxc in used:
            maxc += 1
        cid = 'C%d' % maxc
        used.add(cid)
        hrs = 48 if (m.get('level') in ('专科', '高职')) else 64
        idx = len(have)
        b['courses'].append({
            'id': cid, 'name': nm, 'schoolId': m['schoolId'],
            'category': '专业核心课' if idx < 3 else '专业（群）课程',
            'assess': '考试' if idx % 2 == 0 else '考查',
            'hours': hrs, 'hoursLecture': hrs // 2, 'hoursPractice': hrs - hrs // 2,
            'credit': 3 if hrs == 48 else 4,
            'majors': [m['name']],
            'partnerCompanies': CO.get(fam, ['COM07', 'COM01']),
            'intro': '%s面向%s专业开设，围绕%s方向的核心知识组织教学，通过项目化任务训练实践能力。'
                     % (nm, m['name'], fam),
        })
        names.append(nm)
        have.append(b['courses'][-1])
        need -= 1
        added += 1

json.dump(b, open('data/base.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
c = Counter()
for x in b['courses']:
    for n in (x.get('majors') or []):
        c[(x.get('schoolId'), n)] += 1
cnt = Counter(c.values())
print('新增课程:', added, '| 课程总数:', len(b['courses']))
print('每专业课程数分布:', dict(sorted(cnt.items())))
