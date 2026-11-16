import React, {useEffect, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {App, Avatar, Badge, Button, Card, ConfigProvider, Empty, Form, Input, Menu, Modal, Select, Space, Tabs, Tag, Typography, theme} from 'antd';
import {ApartmentOutlined, ArrowUpOutlined, BookOutlined, BulbOutlined, CodeOutlined, CompassOutlined, FileTextOutlined, FolderOutlined, MessageOutlined, PlusOutlined, SearchOutlined, TeamOutlined, UserOutlined} from '@ant-design/icons';

const spaces = ['公共知识空间', '产品设计部空间', '研发中心空间'];
const initialLibraries = [
  {id:'market', name:'市场部知识库', description:'品牌物料、投放策略、竞品分析与活动复盘资料库', space:spaces[0], documents:89, icon:'folder', type:'enterprise'},
  {id:'research', name:'研发技术维基', description:'架构设计文档、技术选型记录、线上问题复盘与运维手册汇总', space:spaces[2], documents:356, icon:'code', type:'enterprise'},
  {id:'studio', name:'工作室项目协作库', description:'外包项目的需求文档、交付物与进度同步空间，供全组协作使用', space:spaces[0], documents:42, icon:'team', type:'enterprise'},
  {id:'design', name:'产品设计规范库', description:'设计系统、组件规范、交互模式与视觉走查清单的统一沉淀空间', space:spaces[1], documents:128, icon:'design', type:'enterprise'},
  {id:'help', name:'Deepology 帮助中心', description:'快速掌握 Deepology 知识中心使用精髓，追踪最新动态与最佳实践', space:spaces[0], documents:6, icon:'book', type:'enterprise'}
];
const sections = {enterprise:'企业知识库', personal:'个人知识库', shared:'与我共享'};
const descriptions = {enterprise:'汇集企业知识，让每一次协作都有据可依。', personal:'沉淀你的知识与灵感，建立专属知识空间。', shared:'集中查看他人与你共享的知识内容。'};
const icons = {folder:FolderOutlined, code:CodeOutlined, team:TeamOutlined, design:BulbOutlined, book:BookOutlined};
const root = document.getElementById('dw-ant-root');

function KnowledgeCenter() {
  const {message} = App.useApp();
  const [libraries, setLibraries] = useState(initialLibraries);
  const initialTab = window.openai?.widgetState?.modelContent?.tab;
  const [tab, setTab] = useState(Object.hasOwn(sections, initialTab) ? initialTab : 'enterprise');
  const [space, setSpace] = useState('all');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const [detail, setDetail] = useState(null);
  const [form] = Form.useForm();
  const {token} = theme.useToken();

  useEffect(() => {
    const restore = event => {
      const next = event.detail?.globals?.widgetState?.modelContent;
      if (next && Object.hasOwn(sections, next.tab)) {
        setTab(next.tab);
        setSpace('all');
        setQuery('');
      }
    };
    window.addEventListener('openai:set_globals', restore);
    return () => window.removeEventListener('openai:set_globals', restore);
  }, []);

  function remember(nextTab, nextSpace) {
    window.openai?.setWidgetState?.({modelContent:{tab:nextTab, space:nextSpace}, privateContent:null}).catch(() => {});
  }
  function changeTab(next) {
    setTab(next);
    setSpace('all');
    setQuery('');
    remember(next, 'all');
  }
  function changeSpace(next) {
    setSpace(next);
    remember(tab, next);
  }
  function openCreate() {
    form.resetFields();
    form.setFieldsValue({space:space === 'all' ? spaces[0] : space});
    setCreating(true);
  }
  function createLibrary(values) {
    const item = {id:crypto.randomUUID(), name:values.name.trim(), description:values.description?.trim() || '', space:tab === 'enterprise' ? values.space : '', documents:0, icon:'folder', type:tab};
    setLibraries(current => [item, ...current]);
    setSpace('all');
    setQuery('');
    setCreating(false);
    message.success('已在当前演示中创建知识库');
  }

  const matching = libraries.filter(item => item.type === tab && (tab !== 'enterprise' || space === 'all' || item.space === space) && (item.name + item.description).toLowerCase().includes(query.trim().toLowerCase()));
  const filtered = query.trim() || tab === 'enterprise' && space !== 'all';
  const panel = <section aria-label={sections[tab]}>
    {tab === 'enterprise' && <div className="dw-filters"><Typography.Text type="secondary">项目空间</Typography.Text><Space wrap size={[6,8]}>{['all', ...spaces].map(value => <Tag.CheckableTag key={value} checked={space === value} onChange={() => changeSpace(value)}>{value === 'all' ? '全部空间' : value}</Tag.CheckableTag>)}</Space></div>}
    <div className="dw-ant-toolbar"><Space size={10}><Typography.Title level={5} style={{margin:0}}>{tab === 'enterprise' ? space === 'all' ? '全部知识库' : space : sections[tab]}</Typography.Title><Typography.Text type="secondary" aria-live="polite">{matching.length} 个知识库</Typography.Text></Space><Input className="dw-ant-search" prefix={<SearchOutlined />} allowClear value={query} onChange={event => setQuery(event.target.value)} placeholder="搜索知识库名称或描述" aria-label="搜索当前类型的知识库" /></div>
    {matching.length ? <div className="dw-ant-grid">{matching.map(item => {
      const Icon = icons[item.icon];
      return <Card key={item.id} className="dw-ant-card" styles={{body:{padding:20, minHeight:208, display:'flex', flexDirection:'column'}}}>
        <div className="dw-ant-card-top"><Avatar shape="square" size={36} icon={<Icon />} style={{background:token.colorPrimaryBg, color:token.colorPrimary}} /><Tag variant="filled" style={{margin:0, fontSize:12}}>{item.space || '仅自己可见'}</Tag></div>
        <Button type="text" className="dw-ant-card-title" onClick={() => setDetail(item)}>{item.name}</Button>
        <Typography.Paragraph type="secondary" className="dw-ant-card-description">{item.description || '暂未添加简介'}</Typography.Paragraph>
        <div className="dw-ant-card-footer"><Typography.Text type="secondary"><FileTextOutlined /> {item.documents} 个文档</Typography.Text><Button type="link" size="small" onClick={() => setDetail(item)}>查看知识库 <ArrowUpOutlined rotate={45} /></Button></div>
      </Card>;
    })}</div> : <div className="dw-ant-empty"><Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={<Space orientation="vertical" size={6}><Typography.Text>{filtered ? '没有找到匹配的知识库' : tab === 'shared' ? '暂无共享知识库' : '创建你的第一个知识库'}</Typography.Text><Typography.Text type="secondary">{filtered ? '试试其他关键词，或调整项目空间。' : tab === 'shared' ? '他人与你共享的知识库会显示在这里。' : '将常用资料集中整理，随时查阅与使用。'}</Typography.Text></Space>}>{filtered ? <Button onClick={() => {setQuery(''); setSpace('all');}}>清除筛选</Button> : tab !== 'shared' && <Button icon={<PlusOutlined />} onClick={openCreate}>新建知识库</Button>}</Empty></div>}
  </section>;

  return <div className="dw-ant-shell">
    <aside className="dw-ant-sidebar" aria-label="应用导航">
      <div className="dw-ant-brand">Deepology <small>v1.4.6</small></div>
      <Menu selectedKeys={['knowledge']} items={[{key:'chat',icon:<MessageOutlined />,label:'新会话'},{key:'discover',icon:<CompassOutlined />,label:'发现'},{key:'colleague',icon:<UserOutlined />,label:'我的 AI 同事'},{key:'knowledge',icon:<BookOutlined />,label:'知识中心'},{key:'automation',icon:<ApartmentOutlined />,label:'自动化'},{key:'collaboration',icon:<TeamOutlined />,label:'协作'}]} />
      <div className="dw-ant-workspace"><Typography.Text type="secondary">我的工作区</Typography.Text><span><FolderOutlined /> Deepwork Folder</span><span>新版共享知识库操作手册更新</span><span>知识库产品发版更新简报</span><span>成员与权限模块显示异常排查</span></div>
      <div className="dw-ant-profile"><Avatar style={{background:token.colorPrimaryBg, color:token.colorPrimary}}>张</Avatar><div>张晨<Typography.Text type="secondary">deepexios</Typography.Text></div></div>
    </aside>
    <main className="dw-ant-main">
      <header className="dw-ant-header"><Typography.Text type="secondary">知识中心</Typography.Text><Space><ApartmentOutlined />滴普科技</Space></header>
      <div className="dw-ant-content"><div className="dw-ant-heading"><div><Typography.Title level={3} style={{margin:0, fontSize:24}}>知识中心</Typography.Title><Typography.Paragraph type="secondary" style={{margin:'8px 0 0'}}>{descriptions[tab]}</Typography.Paragraph></div>{tab !== 'shared' && <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>新建知识库</Button>}</div>
        <Tabs activeKey={tab} onChange={changeTab} tabBarGutter={28} items={Object.entries(sections).map(([key,label]) => ({key, label:<Space size={8}>{label}{key === 'enterprise' && <Badge count={libraries.filter(item => item.type === key).length} showZero color={token.colorPrimaryBg} styles={{indicator:{color:token.colorPrimary, boxShadow:'none'}}} />}</Space>, children:tab === key ? panel : null}))} />
      </div>
    </main>
    <Modal title={tab === 'personal' ? '新建个人知识库' : '新建企业知识库'} open={creating} onCancel={() => setCreating(false)} onOk={() => form.submit()} okText="创建知识库" cancelText="取消" destroyOnHidden getContainer={() => root}>
      <Typography.Paragraph type="secondary">创建后可添加文档，逐步完善知识内容。</Typography.Paragraph>
      <Form form={form} layout="vertical" onFinish={createLibrary}>
        <Form.Item name="name" label="知识库名称" rules={[{required:true, whitespace:true, message:'请输入知识库名称'}]}><Input autoFocus maxLength={40} placeholder="例如，产品设计规范库" /></Form.Item>
        {tab === 'enterprise' && <Form.Item name="space" label="所属项目空间" rules={[{required:true, message:'请选择项目空间'}]}><Select options={spaces.map(value => ({value,label:value}))} getPopupContainer={trigger => trigger.parentElement} /></Form.Item>}
        <Form.Item name="description" label="简介"><Input.TextArea rows={3} maxLength={160} placeholder="简单介绍这个知识库的内容与用途" /></Form.Item>
      </Form>
    </Modal>
    <Modal title={detail?.name} open={Boolean(detail)} onCancel={() => setDetail(null)} footer={<Button onClick={() => setDetail(null)}>返回知识中心</Button>} getContainer={() => root}>
      <Typography.Paragraph type="secondary">{detail?.space || '个人知识库'}</Typography.Paragraph><Typography.Paragraph>{detail?.description || '暂未添加简介'}</Typography.Paragraph><Typography.Text type="secondary"><FileTextOutlined /> {detail?.documents} 个文档</Typography.Text>
    </Modal>
  </div>;
}

function Product() {
  const [dark, setDark] = useState(matchMedia('(prefers-color-scheme: dark)').matches);
  useEffect(() => {
    const appearance = matchMedia('(prefers-color-scheme: dark)');
    const update = event => setDark(event.matches);
    appearance.addEventListener('change', update);
    return () => appearance.removeEventListener('change', update);
  }, []);
  return <ConfigProvider theme={{algorithm:dark ? theme.darkAlgorithm : theme.defaultAlgorithm, token:{colorPrimary:dark ? '#83b0ff' : '#0051D6', colorPrimaryHover:'#3473DC', colorText:dark ? '#eeeef0' : '#1F1F1F', colorTextSecondary:dark ? '#a9afb8' : '#70767F', colorBorder:dark ? '#474b52' : '#E2E4E6', colorBorderSecondary:dark ? '#34373b' : '#EDEDED', colorBgContainer:dark ? '#202124' : '#FFFFFF', fontFamily:'"PingFang SC",-apple-system,BlinkMacSystemFont,"Microsoft YaHei",sans-serif', fontSize:14, fontWeightStrong:500, controlHeight:40, borderRadius:10}, components:{Button:{borderRadius:20, primaryShadow:'none', defaultShadow:'none', paddingInline:16}, Card:{borderRadiusLG:20}, Modal:{borderRadiusLG:20}, Tabs:{itemColor:dark ? '#a9afb8' : '#70767F'}, Tag:{defaultBg:dark ? '#303338' : '#ECEEEF'}, Menu:{itemBg:'transparent', itemSelectedBg:dark ? '#303338' : '#ECEEEF', itemSelectedColor:dark ? '#eeeef0' : '#1F1F1F', itemHeight:42, itemBorderRadius:10}}}} getPopupContainer={() => root}>
    <App message={{getContainer:() => root}}><KnowledgeCenter /></App>
  </ConfigProvider>;
}

createRoot(root).render(<Product />);
