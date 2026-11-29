---
title: No.9999【技术】如何发布网站到GitHub?
date: 2020-01-31
update: 2020-02-01
tags: 
 - 原创
categories: 
 - 技术

---
欢迎使用Hexo。

### 新建文章

``` bash
$ hexo new "My New Post"
```

_post 文件夹下会生成相应的md文件。

### 运行本地服务

``` bash
$ hexo server
```

本地运行，直接可以访问。一般用于网站发布前的核查和预览。

### 生成静态文章

``` bash
$ hexo generate
```

将网站处理成为静态页面，主要为了发布到GitHub上。因为GitHub只支持静态页面。

### 应用远程站点

``` bash
$ hexo deploy
```

将生成的静态页面，上传到GitHub上，完成文章的发布。

