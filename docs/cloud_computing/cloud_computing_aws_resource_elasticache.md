---
title: 【IT技術の知見】Amazon ElastiCache
description: Amazon ElastiCacheの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Amazon ElastiCache

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

アプリケーションの代わりに、セッション、クエリキャッシュ、分散ロックなどを管理する。

Redis と Memcached がある。

> - [Redisのキャッシュストア以外の使い方 #Redis - Qiita](https://qiita.com/hharu/items/c8c2954290f920f8a2f6)
> - [Redisを使った分散ロック (SETNX, Redlock) - Carpe Diem](https://christina04.hatenablog.com/entry/redis-distributed-locking)

<br>

### Redis エンジン

#### ▼ Amazon ElastiCache for Redis とは

Redis をキャッシュエンジンとして使用し、インメモリデータストアをフルマネージドで提供する。

<br>

## 02. 仕組み

### AWS リソースの連携例

Amazon ECSのタスクで動くアプリケーションは、Amazon ElastiCacheに接続してキャッシュを読み書きする。

```mermaid
flowchart LR
    n1("Amazon ECS")
    n2("Amazon ElastiCache")

    n1 <-->|キャッシュを読み書きする| n2
```

### クラスター

#### ▼ Redis クラスターとは

複数の Redis ノードを持つ Redis シャードから構成されている。

`1` 個のリクエストを処理するグループ単位である。

![redis-cluster](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/redis-cluster.png)

> - https://docs.aws.amazon.com/AmazonElastiCache/latest/red-ug/WhatIs.Terms.html
> - https://docs.aws.amazon.com/AmazonElastiCache/latest/red-ug/WhatIs.Components.html#WhatIs.Components.Clusters

#### ▼ クラスターモード

クラスターモードを有効化すると、Redis クラスター内に複数の Redis シャードを作成する。

反対に無効化すると、シャードは `1` 個だけ作成される。

> - https://docs.aws.amazon.com/AmazonElastiCache/latest/red-ug/WhatIs.Components.html#WhatIs.Components.ReplicationGroups

<br>

### シャード

#### ▼ Redis シャードとは

Redis ノードのグループであり、処理の実行単位でもある。

同じデータを保管するグループ単位であり、プライマリーノードとレプリカノードが含まれる。

同じ Redis シャード内にある Redis ノード間では、セッションやクエリキャッシュが同期される。

一方で、Amazon Aurora の DB クラスターはこれに相当する概念である。

> - https://docs.aws.amazon.com/AmazonElastiCache/latest/red-ug/WhatIs.Components.html#WhatIs.Components.Shards

<br>

### ノード

#### ▼ Redis ノードとは

セッションやクエリキャッシュを保管するインスタンスのこと。

<br>

## 03. セットアップ

### Terraformによる構築

terraform-aws-modules の ElastiCache モジュールを使用し、Redis のプライマリとレプリカを 1 台ずつ作成する。

既存の VPC と異なる AZ のサブネットを指定し、アプリケーションのセキュリティグループからの接続を許可する。

暗号化と自動フェイルオーバーを有効にし、クライアントは TLS で接続する。

```terraform
module "redis" {
  source  = "terraform-aws-modules/elasticache/aws"
  version = "1.11.2"

  replication_group_id       = "foo-redis"
  engine_version             = "7.1"
  node_type                  = "cache.t4g.small"
  num_cache_clusters         = 2
  automatic_failover_enabled = true
  multi_az_enabled           = true
  vpc_id                     = "vpc-0123456789abcdef0"
  subnet_ids                 = ["subnet-0123456789abcdef0", "subnet-0123456789abcdef1"]
  security_group_rules = {
    application = {
      referenced_security_group_id = "sg-0123456789abcdef0"
    }
  }
}
```

> - [terraform-aws-modules/elasticache/aws (1.11.2) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/elasticache/aws/1.11.2)

<br>

### Redis クラスターの初期設定

#### ▼ 設定項目と説明

<table>
  <thead>
    <tr>
      <th style="text-align:left">設定項目</th>
      <th>説明</th>
      <th>補足</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="text-align:left">クラスターエンジン</td>
      <td>すべての Redis ノードのキャッシュエンジンを設定する。Redis 通常モード、Redis クラスターモードから選択する。</td>
      <td>Redis クラスターモードと同様に、Redis 通常モードもクラスター構成になる。ただし、クラスターモードとはクラスターの構成方法が異なる。</td>
    </tr>
    <tr>
      <td style="text-align:left">ロケーション</td>
      <td></td>
      <td></td>
    </tr>
    <tr>
      <td style="text-align:left">エンジンバージョンの互換性</td>
      <td>すべての Redis ノードのキャッシュエンジンのバージョンを設定する。</td>
      <td>マイナーバージョンが自動的に更新されないように、例えば『<code>6.x</code>』は設定しないほうがよい。</td>
    </tr>
    <tr>
      <td style="text-align:left">パラメーターグループ</td>
      <td>すべての Redis ノードのグローバルオプションを設定する。</td>
      <td>デフォルトを使用せずに自前定義する場合、事前に作成しておく必要がある。</td>
    </tr>
    <tr>
      <td style="text-align:left">ノードのタイプ</td>
      <td></td>
      <td></td>
    </tr>
    <tr>
      <td style="text-align:left">レプリケーション数</td>
      <td>プライマリーノードとは別に、リードレプリカノードをいくつ作成するかを設定する。</td>
      <td>マルチ AZ にプライマリーノードとリードレプリカノードを <code>1</code> 個ずつ配置させる場合、ここでは『<code>1</code> 個』を設定する。</td>
    </tr>
    <tr>
      <td style="text-align:left">マルチ AZ</td>
      <td>プライマリーノードとリードレプリカを異なる AZ に配置するか否かを設定する。合わせて、自動フェイルオーバーを実行できるようになる。</td>
      <td></td>
    </tr>
    <tr>
      <td style="text-align:left">サブネットグループ</td>
      <td>Redis にリクエストを送信できるサブネットを設定する。</td>
      <td></td>
    </tr>
    <tr>
      <td style="text-align:left">セキュリティ</td>
      <td>セキュリティグループを設定する。</td>
      <td></td>
    </tr>
    <tr>
      <td style="text-align:left">クラスターへのデータのインポート</td>
      <td>あらかじめ作成しておいたバックアップをインポートし、これを元に Redis を作成する。</td>
      <td>セッションやクエリキャッシュを引き継げる。そのため、新しい Redis へのセッションデータの移行に役立つ。<br>・<a href="https://docs.aws.amazon.com/AmazonElastiCache/latest/red-ug/backups-seeding-redis.html">https://docs.aws.amazon.com/AmazonElastiCache/latest/red-ug/backups-seeding-redis.html</a></td>
    </tr>
    <tr>
      <td style="text-align:left">バックアップ</td>
      <td>バックアップの有効化、保持期間、時間を設定する。</td>
      <td>バックアップを取るほどでもないため、無効化しておいて問題ない。</td>
    </tr>
    <tr>
      <td style="text-align:left">メンテナンス</td>
      <td>メンテナンスの時間を設定する。</td>
      <td></td>
    </tr>
  </tbody>
</table>

<br>

## 04. セッション情報の保管

### セッション管理機能とは

アプリケーションがセッション ID を管理する代わりに、セッション ID を管理する。

冗長化されたそれぞれのアプリケーションは、ユーザーのログイン後に、Amazon ElastiCache から共通のセッション ID を取得する。

![elasticache_session-management](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/elasticache_session-management.png)

### Amazon ElastiCache を使用しない場合

アプリケーションが特にコンテナの場合、アプリでセッションデータを管理してしまうと、該当のセッションを持ったコンテナが他のコンテナにセッションデータを引き継げず、スケールイン/スケールアウトしてしまう。

一方で、Amazon ElastiCache に管理を切り分けることで、コンテナがスケールイン/スケールアウトしても、ログイン状態を維持できるようになる。

<br>

## 05. クエリキャッシュ

### クエリキャッシュ管理機能とは

Amazon RDS に対する SQL と読み出されたデータを、キャッシュとして管理する。

DB 側でのクエリキャッシュはパフォーマンス上の問題から廃止になっており、DB からクエリキャッシュ機能を切り分けた Amazon ElastiCache が必要になる。

![elasticache_query-cache_1](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/elasticache_query-cache_1.png)

> - [Amazon ElastiCache を使用して RDS for MySQL ワークロードのコストを最適化し、パフォーマンスを向上させる \| Amazon Web Services ブログ](https://aws.amazon.com/jp/blogs/news/optimize-cost-and-boost-performance-of-rds-for-mysql-using-amazon-elasticache-for-redis/)
> - [MySQL 8.0 : クエリーキャッシュのサポート終了 \| Yakst](https://yakst.com/ja/posts/4612)

### 仕組み

1. アプリケーションは、Amazon RDS の前に、Redis に対して Read 処理を実行する。

   ```mysql
   SELECT * FROM users;
   ```

2. 初めて実行された SQL の場合、Redis は SQL をキーとして保管し、キャッシュがないことをアプリケーションへ返却する。

3. アプリケーションは Amazon RDS に対して Read 処理を実行する。

4. データが読み出される。

5. アプリケーションは Redis にデータを登録する。

   ```bash
   # Amazon ElastiCacheには、SQLの実行結果がまだ保管されていない

   *** no cache ***
   {"id"=>"1", "name"=>"alice"}
   {"id"=>"2", "name"=>"bob"}
   {"id"=>"3", "name"=>"charles"}
   {"id"=>"4", "name"=>"donny"}
   {"id"=>"5", "name"=>"elie"}
   {"id"=>"6", "name"=>"fabian"}
   {"id"=>"7", "name"=>"gabriel"}
   {"id"=>"8", "name"=>"harold"}
   {"id"=>"9", "name"=>"Ignatius"}
   {"id"=>"10", "name"=>"jonny"}
   ```

   ![elasticache_query-cache_2](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/elasticache_query-cache_2.png)

6. 次回、アプリケーションは、Amazon RDS の前に、Redis に対して Read 処理を実行する。

   ```mysql
   SELECT * FROM users;
   ```

7. Redis は、SQL をキーにしてデータを特定し、アプリケーションに返却する。

   ```bash
   # Amazon ElastiCacheには、SQLの実行結果が既に保管されている

   *** cache hit ***
   {"id"=>"1", "name"=>"alice"}
   {"id"=>"2", "name"=>"bob"}
   {"id"=>"3", "name"=>"charles"}
   {"id"=>"4", "name"=>"donny"}
   {"id"=>"5", "name"=>"elie"}
   {"id"=>"6", "name"=>"fabian"}
   {"id"=>"7", "name"=>"gabriel"}
   {"id"=>"8", "name"=>"harold"}
   {"id"=>"9", "name"=>"Ignatius"}
   {"id"=>"10", "name"=>"jonny"}
   ```

<br>

## 06. 障害復旧

### Redis のフェイルオーバー

プライマリーノードで障害が起こった場合に、リードレプリカノードをプライマリーノードに自動的に昇格する。

<table>
  <thead>
    <tr>
      <th>障害の発生したノード</th>
      <th>挙動</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>プライマリーノード</td>
      <td>リードレプリカの <code>1</code> 個がプライマリーノードに昇格し、障害が起きたプライマリーノードと置き換わる。</td>
    </tr>
    <tr>
      <td>リードレプリカノード</td>
      <td>障害が起きたリードレプリカノードが、別の新しいものに置き換わる。</td>
    </tr>
  </tbody>
</table>

<br>

## 07. 停止時間の管理

### ダウンタイムの発生条件

<table>
  <thead>
    <tr>
      <th>変更する項目</th>
      <th>ダウンタイムの有無</th>
      <th>ダウンタイム</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>エンジンバージョン</td>
      <td>あり</td>
      <td><code>1</code> 分 <code>30</code> 秒ほどのダウンタイムが発生する。</td>
    </tr>
  </tbody>
</table>

<br>

## 08. 計画停止

### 計画的なダウンタイムとは

Redis クラスターでは、設定値 (例：エンジンバージョン) のアップグレード時に、Redis ノードの再起動が必要である。

サイトの利用者に与える影響を小さくできるように、計画的にダウンタイムを発生させる必要がある。

### バックアップとインポートによるダウンタイムの最小化

以下の手順で、ダウンタイムを最小限にしてアップグレードできる。

1. Redis のセッションやクエリキャッシュを S3 にエクスポートする。

2. 新しい Redis を作成する。このとき、インポートを使用して、セッションやクエリキャッシュを引き継いだ Redis クラスターを別途作成する。

3. 新しく作成した Redis クラスターをアップグレードする。

4. アプリケーションの接続先を古い Redis クラスターから新しいものに変更する。

5. 古い Redis クラスターを削除する。

<br>
