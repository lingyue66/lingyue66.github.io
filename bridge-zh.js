/* ============================================================
 * Bridge 后台中文化 · 运行时翻译脚本
 * 原理：MutationObserver 监听 DOM 变化，按词典将界面英文文案
 *       替换为中文。不改插件本体，升级插件不受影响。
 * 注意：本脚本以同步方式引入在 <head> 中，启动逻辑必须等
 *       DOMContentLoaded（此时 body 才存在）。
 * ============================================================ */

(function () {
  'use strict';

  // ---------- 中英文案词典 ----------
  var DICT = {
    // 顶部导航
    'Posts': '文章',
    'Pages': '页面',
    'Files': '文件',
    'Theme': '主题',
    'Plugins': '插件',
    'Settings': '设置',
    'New post': '新建文章',
    'New page': '新建页面',
    'My site': '我的网站',
    'Scaffolds': '模板',
    'Discover': '发现',
    'Installed': '已安装',
    'Scripts': '脚本',

    // 列表页
    'Search': '搜索',
    'Show only drafts': '只看草稿',
    'Categories': '分类',
    'Tags': '标签',
    'New folder': '新建文件夹',
    'Add files': '添加文件',
    'Create folder': '创建文件夹',
    'Create new folder': '创建新文件夹',
    'Create new page': '创建新页面',
    'Create new post': '创建新文章',
    'Create new scaffold': '创建新模板',
    'Create page': '创建页面',
    'Create post': '创建文章',
    'Create': '创建',
    'New': '新建',
    'Delete': '删除',
    'Rename': '重命名',
    'Rename scaffold': '重命名模板',
    'Save': '保存',
    'Publish': '发布',
    'Unpublish': '取消发布',
    'Download': '下载',
    'Upload': '上传',
    'Upload your files': '上传文件',
    'Drop here to upload files.': '拖拽文件到这里上传',
    'Selected files: ': '已选择文件：',
    'Today': '今天',
    'Clear': '清空',
    'OK': '确定',
    'Cancel': '取消',
    'Close': '关闭',
    'Go back': '返回',
    'Previous': '上一步',
    'Next': '下一步',
    'Discard changes': '放弃更改',
    'Active': '使用中',

    // 编辑页
    'Front matter': '文章属性',
    'Preview': '预览',
    'Filename:': '文件名：',
    'Version': '版本',
    'Website': '网站',
    'Demo': '演示',
    'Description': '描述',
    'Name': '名称',

    // 提示消息（含表情原样保留）
    'Saved!': '已保存！',
    'The config has been saved! ': '配置已保存！ ',
    'The scaffold has been saved! ': '模板已保存！ ',
    'Deleting ...': '删除中…',
    'Publishing ...': '发布中…',
    'Unpublishing ...': '取消发布中…',
    "Oh no, I can't create new folder 😟 ": '糟糕，无法创建文件夹 😟 ',
    "Oh no, I can't create new page 😟 ": '糟糕，无法创建页面 😟 ',
    "Oh no, I can't create new post 😟 ": '糟糕，无法创建文章 😟 ',
    "Oh no, I can't create new scaffold. 😟 ": '糟糕，无法创建模板 😟 ',
    "Oh no, I can't delete the file. 😟 ": '糟糕，无法删除文件 😟 ',
    "Oh no, I can't delete the folder. 😟 ": '糟糕，无法删除文件夹 😟 ',
    "Oh no, I can't delete the page. 😟 ": '糟糕，无法删除页面 😟 ',
    "Oh no, I can't delete the post. 😟 ": '糟糕，无法删除文章 😟 ',
    "Oh no, I can't delete the scaffold. 😟 ": '糟糕，无法删除模板 😟 ',
    "Oh no, I can't publish the post. 😟 ": '糟糕，无法发布文章 😟 ',
    "Oh no, I can't rename the scaffold. 😟 ": '糟糕，无法重命名模板 😟 ',
    "Oh no, I can't save the config. 😟 ": '糟糕，无法保存配置 😟 ',
    "Oh no, I can't save the page. 😟 ": '糟糕，无法保存页面 😟 ',
    "Oh no, I can't save the post. 😟 ": '糟糕，无法保存文章 😟 ',
    "Oh no, I can't save the scaffold. 😟 ": '糟糕，无法保存模板 😟 ',
    "Oh no, I can't unpublish the post. 😟 ": '糟糕，无法取消发布 😟 ',
    "Sorry, I can't find the page you're looking for.": '抱歉，找不到你要的页面。',
    "Sorry, I can't find the post you're looking for.": '抱歉，找不到你要的文章。',
    "I can't find the theme you're looking for.": '找不到你要的主题。',
    'This page is missing a title': '这个页面缺少标题',
    'This post is missing a title': '这篇文章缺少标题',
    'Front matter contains errors.': '文章属性区有错误。',
    'Front matter must end with ---': '属性区必须以 --- 结尾',
    'Are you sure you want to publish this now?': '确定现在发布吗？',
    'Are you sure you want to unpublish this post?': '确定取消发布这篇文章吗？',
    'Enter a name for the new folder:': '输入新文件夹的名称：',
    'Enter a name for the new page:': '输入新页面的名称：',
    'Enter a name for the new post:': '输入新文章的标题：',
    'Enter a name for the new scaffold:': '输入新模板的名称：',
    'Enter the new path:': '输入新的路径：',
    'This folder is empty.': '这个文件夹是空的。',
    'The scripts folder is empty.': '脚本文件夹是空的。',
    'Hello world': '你好，世界',
    'Network Error': '网络错误',
    'Cannot complete rename action.': '无法完成重命名。',
    'Cannot create new folder.': '无法创建新文件夹。',
    'Cannot create new page.': '无法创建新页面。',
    'Cannot create new post.': '无法创建新文章。',
    'Unable to create scaffold.': '无法创建模板。',
    'Unable to delete folder.': '无法删除文件夹。',
    'Unable to delete page.': '无法删除页面。',
    'Unable to delete post.': '无法删除文章。',
    'Unable to delete scaffold.': '无法删除模板。',
    'Unable to delete this file.': '无法删除这个文件。',
    'Unable to publish post.': '无法发布文章。',
    'Unable to rename scaffold.': '无法重命名模板。',
    'Unable to save config.': '无法保存配置。',
    'Unable to save page.': '无法保存页面。',
    'Unable to save post.': '无法保存文章。',
    'Unable to save scaffold.': '无法保存模板。',
    'Unable to unpublish post.': '无法取消发布。',

    // 输入框占位符
    '<Insert page name>': '<输入页面名称>',
    '<Insert post title>': '<输入文章标题>',
    '<Insert scaffold name>': '<输入模板名称>'
  };

  // 带数量后缀的文案，如 "Categories (3)" → "分类 (3)"
  var COUNTABLE = {
    'Categories': '分类',
    'Tags': '标签'
  };

  function translateTextNode(node) {
    if (!node || node.nodeType !== 3) return; // TEXT_NODE
    var raw = node.nodeValue;
    if (!raw) return;
    var text = raw.trim();
    if (!text) return;

    if (DICT[text]) {
      node.nodeValue = raw.replace(text, DICT[text]);
      return;
    }
    var m = text.match(/^(Categories|Tags)\s*\((\d+)\)$/);
    if (m) {
      node.nodeValue = raw.replace(text, COUNTABLE[m[1]] + ' (' + m[2] + ')');
    }
  }

  function translatePlaceholder(el) {
    if (!el || !el.getAttribute) return;
    var ph = el.getAttribute('placeholder');
    if (ph && DICT[ph]) {
      el.setAttribute('placeholder', DICT[ph]);
    }
  }

  function translateElement(el) {
    if (!el || el.nodeType !== 1) return; // ELEMENT_NODE
    // 跳过代码编辑器内部
    if (el.closest && el.closest('.CodeMirror')) return;
    if (el.tagName === 'CODE' || el.tagName === 'PRE') return;

    translatePlaceholder(el);
    // 处理 el 内所有带 placeholder 的输入控件（TreeWalker 不走属性）
    try {
      var phEls = el.querySelectorAll('[placeholder]');
      for (var i = 0; i < phEls.length; i++) {
        translatePlaceholder(phEls[i]);
      }
    } catch (e) {}
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null, false);
    var node;
    while ((node = walker.nextNode())) {
      translateTextNode(node);
    }
  }

  function boot() {
    if (!document.body) return;

    // 翻译当前已渲染的 DOM
    translateElement(document.body);

    // 监听 React 后续渲染
    var observer = new MutationObserver(function (mutations) {
      try {
        mutations.forEach(function (mutation) {
          Array.prototype.slice.call(mutation.addedNodes).forEach(function (n) {
            try {
              if (n.nodeType === 3) {
                translateTextNode(n);
              } else if (n.nodeType === 1) {
                translateElement(n);
              }
            } catch (e) { /* 单节点失败不影响其他 */ }
          });
          if (mutation.type === 'attributes' && mutation.attributeName === 'placeholder') {
            translatePlaceholder(mutation.target);
          }
        });
      } catch (e) { /* 回调级错误吞掉，保住 observer */ }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['placeholder']
    });

    // 兜底轮询（覆盖弹窗、toast 等延迟渲染）
    var tick = 0;
    setInterval(function () {
      tick++;
      translateElement(document.body);
      if (tick === 5) {
        try { document.documentElement.setAttribute('data-zh-ticks', '5'); } catch (e) {}
      }
    }, 300);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
