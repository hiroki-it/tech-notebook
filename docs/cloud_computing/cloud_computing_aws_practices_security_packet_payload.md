---
title: 【IT技術の知見】アプリケーションデータ安全性
description: アプリケーションデータ安全性の知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "プラクティス集"
---

# アプリケーションデータ安全性

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

### OSI 層と AWS リソースの対応関係

OSI 層と AWS リソースの対応関係を以下に示す。

AWS リソースごとにセキュリティを考慮する。

<table>
  <thead>
    <tr>
      <th>OSI 層</th>
      <th>OSI 層の番号</th>
      <th>対応する AWS リソース</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>アプリケーション層</td>
      <td><code>L7</code></td>
      <td rowspan="3">AWS ALB、Amazon EC2、Amazon RDS、Amazon Route 53、Amazon S3</td>
    </tr>
    <tr>
      <td>プレゼンテーション層</td>
      <td><code>L6</code></td>
    </tr>
    <tr>
      <td>セッション層</td>
      <td><code>L5</code></td>
    </tr>
    <tr>
      <td>トランスポート層</td>
      <td><code>L4</code></td>
      <td>セキュリティグループ、AWS NLB</td>
    </tr>
    <tr>
      <td>ネットワーク層</td>
      <td><code>L3</code></td>
      <td>AWS Internet Gateway、AWS NAT Gateway、AWS Transit Gateway</td>
    </tr>
    <tr>
      <td>データリンク層</td>
      <td><code>L2</code></td>
      <td>Amazon VPC、サブネット</td>
    </tr>
    <tr>
      <td>物理層</td>
      <td><code>L1</code></td>
      <td>仮想化のため、意識しなくてもよい。</td>
    </tr>
  </tbody>
</table>

> - [コラム - AWSではじめよう、ネットワークの世界 \| 第2回 『OSI階層モデル』をマスターして、『通信』を理解しよう！｜CTC教育サービス 研修/トレーニング](https://www.school.ctc-g.co.jp/columns/tsumura/tsumura02.html)
> - [ネットワークトラフィックディストリビューション - Elastic Load Balancing - アマゾン ウェブ サービス](https://aws.amazon.com/jp/elasticloadbalancing/features/)

<br>

## 02. 仕組み

### AWS サービスの連携例

AWS ALBとAWS WAFを組み合わせると、Web ACLのルールに従ってHTTPリクエストを許可またはブロックできる。

```mermaid
flowchart LR
    n1("AWS ALB")
    n2("AWS WAF")

    n1 -->|HTTP リクエストの検査を求める| n2
    n2 -->|許可またはブロックを判定する| n1
```

### L2 における防御の考え方

#### ▼ `L2` の防御方法

`L2` の攻撃を Amazon VPC やプライベートサブネットで防御する。

例えば、システムのコンポーネントごとに異なるプライベートサブネット (アプリ、DB、外部オンプレシステムへのプロキシ) を設ける。

これにより、いずれかのコンポーネントに侵入されても、他コンポーネントへの侵入を最小限に防げる。

なお、パブリックサブネットには Amazon EC2 は置かない。

> - [Infrastructure protection - AWS Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/2023-10-03/framework/sec-infrastructure.html)

<br>

### L3 における防御の考え方

#### ▼ `L3` の防御方法

`L3` の攻撃をセキュリティグループや Transit Gateway で防御する。

> - [Infrastructure protection - AWS Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/2023-10-03/framework/sec-infrastructure.html)

<br>

### L7 における防御の考え方

#### ▼ `L7` の防御方法

`L7` の攻撃を AWS WAF や Certificate Manager で防御する。

代わりに、アプリケーションの実装で防御してもよい。

> - [Infrastructure protection - AWS Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/2023-10-03/framework/sec-infrastructure.html)

<br>

## 03. セットアップ

### Terraformによる構築

terraform-aws-modules の Security Group モジュールを使用し、指定した CIDR からの HTTPS 通信だけを受信するセキュリティグループを作成する。

既存の VPC を指定し、作成後に対象リソースへ紐付ける。

```terraform
module "security_group" {
  source  = "terraform-aws-modules/security-group/aws"
  version = "6.0.0"

  name   = "foo-https"
  vpc_id = "vpc-0123456789abcdef0"
  ingress_rules = {
    https = {
      ip_protocol = "tcp"
      from_port   = 443
      to_port     = 443
      cidr_ipv4   = "203.0.113.0/24"
    }
  }
}
```

> - [terraform-aws-modules/security-group/aws (6.0.0) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/security-group/aws/6.0.0)

<br>

## 04. CIDR によるアドレス管理

`1` 個の Amazon VPC 内には複数のサブネットが入る。

そのため、サブネットの CIDR ブロックは、サブネットの個数だけ含めなければならない。

また、Amazon VPC が持つ CIDR ブロックから、Amazon VPC 内の各 AWS リソースに IP アドレスを割り当てていかなければならず、Amazon VPC 内で IP アドレスが枯渇しないようにする。

RFC1918 では、以下の CIDR ブロックが推奨である。

<table>
  <thead>
    <tr>
      <th>RFC1918 推奨の CIDR ブロック</th>
      <th>IP アドレス</th>
      <th>個数</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>10.0.0.0/8</code></td>
      <td><code>10.0.0.0</code>～<code>10.255.255.255</code></td>
      <td><code>16777216</code></td>
    </tr>
    <tr>
      <td><code>172.16.0.0/12</code></td>
      <td><code>172.16.0.0</code>～<code>172.31.255.255</code></td>
      <td><code>1048576</code></td>
    </tr>
    <tr>
      <td><code>192.168.0.0/16</code></td>
      <td><code>192.168.0.0</code>～<code>192.168.255.255</code></td>
      <td><code>65536</code></td>
    </tr>
  </tbody>
</table>

> - [【AWS】Amazon VPCに割り当てるCIDRブロックはどれぐらいが良いのか｜櫻田貴士](https://note.com/takashi_sakurada/n/n502fb0299938)
> - [プライベートIPアドレス − ＠IT ネットワーク用語事典](https://atmarkit.itmedia.co.jp/aig/06network/privateip.html)

<br>

## 05. VPC によるネットワーク分離

### Amazon VPC 全体の CIDR ブロック

あらかじめ、社内にある全アプリケーションの CIDR ブロックをスプレッドシートなどで一括管理しておく。

このとき、CIDR ブロックと、その開始 IP アドレスと終了 IP アドレスをメモしておくとよい。

各アプリケーション間で Transit Gateway やピアリング接続を利用する可能性がある場合は、注意する。

拡張性を考慮して、アプリケーション間の CIDR ブロックは重ならないようにしておく必要がある。

例えば、以前に開発したアプリケーションが `10.200.47.0` までを使用していた場合、`10.200.48.0` から使用を始める。

また、Amazon VPC で許可される IP アドレスの個数は最多 `65536` 個 (`/16`) で最少 16 個 (`*.*.*.*/28`) であり、実際は `512` 個 (`*.*.*.*/23`) ほどあれば問題ないため、`10.200.48.0/23` を設定する。

> - https://docs.aws.amazon.com/vpc/latest/userguide/VPC_Subnets.html#SubnetRouting

<br>

## 06. サブネットによるネットワーク分離

### サブネット分割のメリット

サブネットを分割することにより、他のサブネットで発生したネットワーク障害の影響を防いだり、サブネット間のアクセスを制限できる。

> - https://www.dot-plus.com/cloud-service/aws/2611/

### 各サブネットの CIDR ブロック

Amazon VPC の IP アドレスの最初から、パブリックサブネットとプライベートサブネットを割り当てる。

このとき、Amazon VPC 内の各 AWS リソースの特徴に合わせて、CIDR ブロックを割り当てる。

例えば、Amazon VPC の最初の IP アドレスを `10.0.0.0` とした場合は、1 つ目のパブリックサブネットのサブネットマスクは、`10.0.0.0` から始める。

パブリックサブネットとプライベートサブネットを冗長化する場合は、Amazon VPC の IP アドレス数をサブネット数で割って各サブネットの IP アドレス数を算出し、CIDR ブロックを設定する。

例えば、Amazon VPC のサブネットマスクを `/16` としている場合は、各サブネットのサブネットマスクは `/24` とする。

一方で、Amazon VPC を `/23` としている場合は、各サブネットは `/27` とする。

また、各サブネットの CIDR ブロックを同じにする必要はない。例えば、アプリケーションが稼働するサブネットの IP アドレス数がやや多くなるようにし、代わりに、DB の稼働するサブネットの IP アドレス数を少なくする設計でもよい。

<table>
  <thead>
    <tr>
      <th>AWS リソース</th>
      <th>最低限の IP アドレス数</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>AWS ALB</td>
      <td>AWS ALB 当たり <code>8</code> 個</td>
    </tr>
    <tr>
      <td>AWS AutoScaling</td>
      <td>自動水平スケーリング時の Amazon EC2 最大数と同じ個数</td>
    </tr>
    <tr>
      <td>Amazon VPC エンドポイント</td>
      <td>Amazon VPC エンドポイント当たり、IP アドレス <code>1</code> 個</td>
    </tr>
    <tr>
      <td>Amazon ECS、Amazon EKS</td>
      <td>Elastic Network Interface 数と同じ個数</td>
    </tr>
    <tr>
      <td>AWS Lambda</td>
      <td>Elastic Network Interface 数と同じ個数</td>
    </tr>
  </tbody>
</table>

> - https://d0.awsstatic.com/events/jp/2017/summit/slide/D2T3-5.pdf
> - [Amazon VPC設計時に気をつけたい基本の5のこと \| DevelopersIO](https://dev.classmethod.jp/articles/amazon-vpc-5-tips/)

### アクセスタイプ別の命名

パブリックネットワークとの通信の遮断具合から名前をつける。

<table>
  <thead>
    <tr>
      <th>名前</th>
      <th>種類</th>
      <th>役割</th>
      <th>配置例</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>public サブネット</td>
      <td>パブリック</td>
      <td>非武装地帯として動作する。Internet Gateway を介して、パブリックネットワークからのリクエストを待ち受ける。</td>
      <td>AWS ALB、AWS NAT Gateway</td>
    </tr>
    <tr>
      <td>protected サブネット</td>
      <td>プライベート</td>
      <td>内部ネットワークとして動作する。パブリックネットワークからアクセスできず、同じ Amazon VPC 内からのリクエストのみを待ち受ける。また、public サブネットの AWS NAT Gateway を介してリクエストを送信する。</td>
      <td>Amazon EC2、Fargate</td>
    </tr>
    <tr>
      <td>private サブネット</td>
      <td>プライベート</td>
      <td>内部ネットワークとして動作する。パブリックネットワークからアクセスできず、前述の protected サブネット内からのリクエストのみを待ち受ける。また、リクエストを送信しない。</td>
      <td>Amazon RDS、Redis</td>
    </tr>
  </tbody>
</table>

![subnet_accsess-type](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/subnet_accsess-type.png)

> - [AWS はじめてのネットワーク構築 1 – ほのぼの万事屋 \| ほのぼの万事屋](https://mihono-bourbon.com/aws-network-1/)

### コンポーネントタイプ別の命名

![subnet_component-type](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/subnet_component-type.png)

配置するコンポーネントの種類に関する名前をつける。

<table>
  <thead>
    <tr>
      <th>名前</th>
      <th>種類</th>
      <th>役割</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>frontend サブネット</td>
      <td>パブリック</td>
      <td>非武装地帯として動作する。<code>L7</code> ロードバランサー (AWS ALB) 、ルーター (AWS NAT Gateway) 、<code>ssh</code> コマンドで接続する踏み台サーバー (Amazon EC2) を配置する。</td>
    </tr>
    <tr>
      <td>application サブネット</td>
      <td>プライベート</td>
      <td>内部ネットワークとして動作する。App サーバー (Amazon EC2、Amazon ECS、Amazon EKS) 、リバースプロキシサーバー (Amazon EC2、Amazon ECS、Amazon EKS) 、AWS SSM Session Manager で接続する踏み台サーバー (Amazon EC2) を配置する。</td>
    </tr>
    <tr>
      <td>datastore サブネット</td>
      <td>プライベート</td>
      <td>内部ネットワークとして動作する。DB サーバー (Amazon Aurora、AWS Redis) を配置する。</td>
    </tr>
  </tbody>
</table>

> - [必要な時だけNAT Gatewayを作成する方法 \| DevelopersIO](https://dev.classmethod.jp/articles/create_nat_gateway/)

<br>

## 07. ルーティングの制御

サブネットに紐付けるルートテーブルの宛先を制限することで、サブネット内のリクエストを Amazon VPC 内に閉じるか、パブリックネットワークに公開するかを制御できる。

![route-table](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/route-table.png)

### プライベートサブネットのリクエストをパブリックネットワークに公開する場合

上の図中で、サブネット `3` にはルートテーブル `2` が紐付けられている。

サブネット 3 内の宛先のプライベート IP アドレスが、`10.0.0.0/16` の範囲内にあれば、リクエストと見なし、local (Amazon VPC 内の他サブネット) を宛先に選択する。

一方で、`0.0.0.0/0` (local 以外の全 IP アドレス) の範囲内にあれば、リクエストと見なし、Internet Gateway を宛先に選択する。

<table>
  <thead>
    <tr>
      <th style="text-align:center">Destination (プライベート CIDR ブロック)</th>
      <th style="text-align:center">Target</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="text-align:center"><code>10.0.0.0/16</code> (Amazon VPC の CIDR ブロック)</td>
      <td style="text-align:center">local</td>
    </tr>
    <tr>
      <td style="text-align:center"><code>0.0.0.0/0</code></td>
      <td style="text-align:center">Internet Gateway</td>
    </tr>
  </tbody>
</table>

### プライベートサブネットのリクエストを Amazon VPC 内に閉じる場合

上の図中で、サブネット `2` にはルートテーブル 1 が紐付けられている。

サブネット `2` 内の宛先のプライベート IP アドレスが、`10.0.0.0/16` の範囲内にあれば、リクエストと見なし、local (Amazon VPC 内の他サブネット) を宛先に選択する。

一方で、範囲外にあれば通信を破棄する。

<table>
  <thead>
    <tr>
      <th style="text-align:center">Destination (プライベート CIDR ブロック)</th>
      <th style="text-align:center">Target</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="text-align:center"><code>10.0.0.0/16</code> (Amazon VPC の CIDR ブロック)</td>
      <td style="text-align:center">local</td>
    </tr>
  </tbody>
</table>

### プライベートサブネットのリクエストを同一サブネット内に閉じる場合

プライベートサブネットでネットワークを完全に閉じる場合、ルートテーブルにサブネットの CIDR ブロックを設定する。

<table>
  <thead>
    <tr>
      <th style="text-align:center">Destination (プライベート CIDR ブロック)</th>
      <th style="text-align:center">Target</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="text-align:center"><code>10.0.0.0/24</code> (サブネット <code>1</code> の CIDR ブロック)</td>
      <td style="text-align:center">local</td>
    </tr>
  </tbody>
</table>

> - [ネットワークエンジニアが教える！AWSのVPCルーターの全て \| one more step](https://koejima.com/archives/1950/)

<br>

## 08. セキュリティグループによる通信制御

### セキュリティグループによる防御

`L3` の攻撃をセキュリティグループで防御する。

例えば、Amazon EKS の Node グループごとに異なるセキュリティグループを紐づけている。

ネットワークに公開する Node グループのセキュリティグループでは、特定の送信元 IP アドレスからのアクセスのみを許可する。

公開しない Node グループでは、他の Node グループの Amazon EC2 からのみアクセスを許可する。

これらにより、インターネットからは信頼できるクライアントからのアクセスのみを受信し、Node グループ間でも最小限のアクセスのみに制限できる

なお、ACL でも `L3` を防御できるが、ネットワークが複雑になることを防ぐために ACL では通信制限は採用しなくてもよい。

### セキュリティグループ (インバウンド) による防御

#### ▼ アプリケーションサーバー (Amazon EC2) の場合

AWS ALB に割り振られる可能性のある IP アドレスを許可するために、AWS ALB のセキュリティグループ ID、またはサブネットの CIDR ブロックを設定する。

<table>
  <thead>
    <tr>
      <th>タイプ</th>
      <th>プロトコル</th>
      <th>ポート</th>
      <th>ソース</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>HTTP</td>
      <td>TCP</td>
      <td><code>80</code></td>
      <td>AWS ALB のセキュリティグループ ID</td>
      <td>HTTP access from AWS ALB</td>
    </tr>
    <tr>
      <td>HTTPS</td>
      <td>TCP</td>
      <td><code>443</code></td>
      <td>踏み台サーバー (Amazon EC2) のセキュリティグループ ID</td>
      <td>SSH access from bastion Amazon EC2</td>
    </tr>
  </tbody>
</table>

#### ▼ `ssh` コマンドで接続する踏み台サーバー (Amazon EC2) の場合

`ssh` コマンドで踏み台サーバー (Amazon EC2) に接続する場合、踏み台サーバー (Amazon EC2) をパブリックサブネットに配置する必要がある。

また、セキュリティグループのインバウンドルールで SSH プロトコルを許可する必要がある。

```bash
$ ssh -o serveraliveinterval=60 -f -N -L 3306:<Amazon Auroraのリーダーエンドポイント>:3306 -i "~/.ssh/foo.pem" <踏み台サーバーの実行ユーザー>@<踏み台サーバーのホスト> -p 22
```

<table>
  <thead>
    <tr>
      <th>タイプ</th>
      <th>プロトコル</th>
      <th>ポート</th>
      <th>ソース</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>SSH</td>
      <td>TCP</td>
      <td><code>22</code></td>
      <td>社内のグローバル IP アドレス</td>
      <td>SSH access from global ip address</td>
    </tr>
  </tbody>
</table>

#### ▼ AWS SSM Session Manager で接続する踏み台サーバー (Amazon EC2) の場合

`aws ssm start-session` コマンドで踏み台サーバー (Amazon EC2) に接続する場合、踏み台サーバー (Amazon EC2) をプライベートサブネットに配置できる。

また、セキュリティグループのインバウンドルールでは何も許可する必要がない。

```bash
$ aws ssm start-session --target <踏み台サーバー (Amazon EC2) インスタンスID> \
    --document-name AWS-StartPortForwardingSessionToRemoteHost \
    --parameters '{"host":["<Amazon Auroraのクラスターエンドポイント>"],"portNumber":["<踏み台サーバー (Amazon EC2) のポート番号>"], "localPortNumber":["<ローカルPCのポート番号>"]}'
```

<table>
  <thead>
    <tr>
      <th>タイプ</th>
      <th>プロトコル</th>
      <th>ポート</th>
      <th>ソース</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>設定なし</td>
      <td>設定なし</td>
      <td>設定なし</td>
      <td>設定なし</td>
      <td>設定なし</td>
    </tr>
  </tbody>
</table>

> - [SSM セッションマネージャーによるBastion設計 #AWS - Qiita](https://qiita.com/s_yanada/items/0f64f746095d85ba3e4c)
> - https://blog.dcs.co.jp/aws/20221124-serverless-bastion.html

#### ▼ EFS の場合

Amazon EC2 に割り振られる可能性のある IP アドレスを許可するために、Amazon EC2 のセキュリティグループ ID、またはサブネットの CIDR ブロックを設定する。

<table>
  <thead>
    <tr>
      <th>タイプ</th>
      <th>プロトコル</th>
      <th>ポート</th>
      <th>ソース</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>NFS</td>
      <td>TCP</td>
      <td><code>2049</code></td>
      <td>Amazon EC2 のセキュリティグループ ID</td>
      <td>NFS access from app Amazon EC2</td>
    </tr>
  </tbody>
</table>

#### ▼ Amazon RDS の場合

Amazon EC2 に割り振られる可能性のある IP アドレスを許可するために、Amazon EC2 のセキュリティグループ ID、またはサブネットの CIDR ブロックを設定する。

<table>
  <thead>
    <tr>
      <th>タイプ</th>
      <th>プロトコル</th>
      <th>ポート</th>
      <th>ソース</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>MYSQL/Amazon Aurora</td>
      <td>TCP</td>
      <td><code>3306</code></td>
      <td>Amazon EC2 のセキュリティグループ ID</td>
      <td>MYSQL access from app Amazon EC2</td>
    </tr>
  </tbody>
</table>

#### ▼ Redis の場合

Amazon EC2 に割り振られる可能性のある IP アドレスを許可するために、Amazon EC2 のセキュリティグループ ID、またはサブネットの CIDR ブロックを設定する。

<table>
  <thead>
    <tr>
      <th>タイプ</th>
      <th>プロトコル</th>
      <th>ポート</th>
      <th>ソース</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>カスタム TCP</td>
      <td>TCP</td>
      <td><code>6379</code></td>
      <td>Amazon EC2 のセキュリティグループ ID</td>
      <td>TCP access from app Amazon EC2</td>
    </tr>
  </tbody>
</table>

#### ▼ AWS ALB の場合

Amazon CloudFront と連携する場合、Amazon CloudFront に割り振られる可能性のある IP アドレスを許可するために、すべての IP アドレスを許可する。

代わりに、Amazon CloudFront に AWS WAF を紐付け、AWS ALB の前で IP アドレスを制限する。

Amazon CloudFront とは連携しない場合、AWS ALB のセキュリティグループで IP アドレスを制限する。

<table>
  <thead>
    <tr>
      <th>タイプ</th>
      <th>プロトコル</th>
      <th>ポート</th>
      <th>ソース</th>
      <th colspan="2">説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>HTTP</td>
      <td>TCP</td>
      <td><code>80</code></td>
      <td><code>0.0.0.0/0</code></td>
      <td colspan="2">HTTP access from Amazon CloudFront</td>
    </tr>
    <tr>
      <td>HTTPS</td>
      <td>TCP</td>
      <td><code>443</code></td>
      <td><code>0.0.0.0/0</code></td>
      <td colspan="2">HTTPS access from Amazon CloudFront</td>
    </tr>
  </tbody>
</table>

#### ▼ NLB の場合

NLB はセキュリティグループをサポートしていない。

そのため、NLB のルーティング先 (Amazon EC2 など) でファイアーウォールを設定する必要がある。

#### ▼ Amazon VPC エンドポイント

Amazon VPC 内から Amazon VPC 外への通信は、Amazon VPC エンドポイントで安全に通信する。

例えば、Amazon EC2 Node から Amazon VPC 外 AWS リソースへの通信では、Amazon VPC エンドポイントを使用する。

Amazon VPC エンドポイントのセキュリティグループでは、Amazon VPC の CIDR からのアウトバウンド通信のみを許可するとよい。

<br>

### セキュリティグループ (アウトバウンド) による防御

#### ▼ AWS ALB の場合

AWS ALB から Amazon EC2 にリクエストをルーティングする場合、特定の Amazon EC2 のみへのルーティングを許可するために、アウトバウンド通信のルールで Amazon EC2 のセキュリティグループ ID を設定する。

<table>
  <thead>
    <tr>
      <th>タイプ</th>
      <th>プロトコル</th>
      <th>ポート</th>
      <th>宛先</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>HTTPS</td>
      <td>TCP</td>
      <td><code>443</code></td>
      <td>宛先の Amazon EC2 のセキュリティグループ ID</td>
      <td>Full access</td>
    </tr>
  </tbody>
</table>

> - [Security groups for your Application Load Balancer - Elastic Load Balancing](https://docs.aws.amazon.com/elasticloadbalancing/latest/application/load-balancer-update-security-groups.html#security-group-recommended-rules)

<br>

## 09. Transit Gateway による接続

### Transit Gateway による防御

AWS データセンター間の通信で使用する Transit Gateway であれば、パケットの物理レイヤーを暗号化できる。

<br>

## 10. AWS WAF によるリクエスト検査

### AWS WAF による防御

`L7` の攻撃を防御する。

> - [Infrastructure protection - AWS Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/2023-10-03/framework/sec-infrastructure.html)

<br>

### AWS WAF ルールによる防御

#### ▼ ユーザーエージェント拒否

悪意のあるユーザーエージェントを拒否する。

ルール：`block-user-agents`

<table>
  <thead>
    <tr>
      <th>Statement の順番</th>
      <th>If a request</th>
      <th>Inspect</th>
      <th>Match type</th>
      <th>Regex pattern set</th>
      <th>Then</th>
      <th>挙動</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>0</code></td>
      <td><code>matches</code></td>
      <td><code>URI path</code></td>
      <td><code>Matches pattern from regex pattern set</code></td>
      <td>文字列セット</td>
      <td>Block</td>
      <td>指定した文字列を含むユーザーエージェントの場合、アクセスすることを拒否する。</td>
    </tr>
  </tbody>
</table>

<table>
  <thead>
    <tr>
      <th>Default Action</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Allow</td>
      <td>指定したユーザーエージェントでない場合、すべてのパスにリクエストを送信することを許可する。</td>
    </tr>
  </tbody>
</table>

#### ▼ CI ツールのアクセスを許可

社内の送信元 IP アドレスのみ許可した状態で、CI ツール (例：GitHub Actions、CircleCI、GitLab CI、Argo Workflows、Tekton など) が社内サービスにリクエストを送信できるようにする。

ルール：`allow-request-including-access-token`

<table>
  <thead>
    <tr>
      <th>Statement の順番</th>
      <th>If a request</th>
      <th>Inspect</th>
      <th>Header field name</th>
      <th>Match type</th>
      <th>String to match</th>
      <th>Then</th>
      <th>挙動</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>0</code></td>
      <td><code>matches</code></td>
      <td><code>Header</code></td>
      <td><code>Authorization</code></td>
      <td><code>Exactly matched  string</code></td>
      <td>『<code>Bearer &lt;アクセストークン文字列&gt;</code>』で文字列を設定する</td>
      <td>Allow</td>
      <td><code>Authorization</code> ヘッダーに指定した文字列を含むリクエストの場合、アクセスすることを拒否する。</td>
    </tr>
  </tbody>
</table>

<table>
  <thead>
    <tr>
      <th>Default Action</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Block</td>
      <td>正しいトークンを持たないアクセスの場合、すべてのパスにリクエストを送信することを拒否する。</td>
    </tr>
  </tbody>
</table>

#### ▼ 特定のパスを社内アクセスに限定

アプリケーションでは、特定の URL パスにリクエストを送信できる送信元 IP アドレスを社内だけに制限する。

`2` 個のルールを作成する必要がある。

ルール：`allow-access--to-url-path`

<table>
  <thead>
    <tr>
      <th>Statement の順番</th>
      <th>If a request</th>
      <th>Inspect</th>
      <th>IP set</th>
      <th>Match type</th>
      <th>Regex pattern set</th>
      <th>Then</th>
      <th>挙動</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>0</code></td>
      <td><code>matches (AND)</code></td>
      <td><code>Originates from an IP address in</code></td>
      <td>社内 IP セット</td>
      <td>-</td>
      <td>-</td>
      <td>-</td>
      <td>社内の送信元 IP アドレスの場合、指定したパスにリクエストを送信することを許可する。</td>
    </tr>
    <tr>
      <td><code>1</code></td>
      <td><code>matches</code></td>
      <td><code>URI path</code></td>
      <td>-</td>
      <td><code>Matches pattern from regex pattern set</code></td>
      <td>文字列セット</td>
      <td>Allow</td>
      <td>0 番目かつ、指定した文字列を含む URL パスアクセスの場合、アクセスすることを許可する。</td>
    </tr>
  </tbody>
</table>

ルール：`block-access-to-url-path`

<table>
  <thead>
    <tr>
      <th>Statement の順番</th>
      <th>If a request</th>
      <th>Inspect</th>
      <th>Match type</th>
      <th>Regex pattern set</th>
      <th>Then</th>
      <th>挙動</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>0</code></td>
      <td><code>matches</code></td>
      <td><code>URI path</code></td>
      <td><code>Matches pattern from regex pattern set</code></td>
      <td>文字列セット</td>
      <td>Block</td>
      <td>指定した文字列を含む URL パスアクセスの場合、アクセスすることを拒否する。</td>
    </tr>
  </tbody>
</table>

<table>
  <thead>
    <tr>
      <th>Default Action</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Allow</td>
      <td>指定した URL パス以外のアクセスの場合、そのパスにリクエストを送信することを許可する。</td>
    </tr>
  </tbody>
</table>

#### ▼ 社内アクセスに限定

アプリケーション全体にリクエストを送信できる送信元 IP アドレスを、特定の IP アドレスだけに制限する。

ルール：`allow-global-ip-addresses`

<table>
  <thead>
    <tr>
      <th>Statement の順番</th>
      <th>If a request</th>
      <th>Inspect</th>
      <th>IP set</th>
      <th>Originating address</th>
      <th>Then</th>
      <th>挙動</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>0</code></td>
      <td><code>matches (OR)</code></td>
      <td><code>Originates from an IP address in</code></td>
      <td>社内 IP セット</td>
      <td>Source IP address</td>
      <td>-</td>
      <td>社内の送信元 IP アドレスの場合、すべてのパスにリクエストを送信することを許可する。</td>
    </tr>
    <tr>
      <td><code>1</code></td>
      <td><code>matches</code></td>
      <td><code>Originates from an IP address in</code></td>
      <td>協力会社 IP セット</td>
      <td>Source IP address</td>
      <td>Allow</td>
      <td>0 番目あるいは、協力会社の送信元 IP アドレスの場合、すべてのパスにリクエストを送信することを許可する。</td>
    </tr>
  </tbody>
</table>

<table>
  <thead>
    <tr>
      <th>Default Action</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Block</td>
      <td>指定した送信元 IP アドレス以外の場合、すべてのパスにリクエストを送信することを拒否する。</td>
    </tr>
  </tbody>
</table>

#### ▼ AWS ALB を直接的に指定することを防ぐ

Amazon Route 53 のドメイン経由ではなく、AWS ALB を直接指定してリクエストを送信することを防ぐ。

AWS ALB の IP アドレスは定期的に変化するため、任意の IP アドレスを指定できる正規表現を定義する必要がある。

```regexp
^((25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])\.){3}(25[0-5]|2[0-4][0-9]|1[0-9][0-9]|[1-9]?[0-9])$
```

ルール：`block-direct-access-to-lb`

<table>
  <thead>
    <tr>
      <th>Statement の順番</th>
      <th>If a request</th>
      <th>Inspect</th>
      <th>Match type</th>
      <th>Regex pattern set</th>
      <th>Then</th>
      <th>挙動</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>0</code></td>
      <td><code>matches</code></td>
      <td><code>Header</code></td>
      <td><code>Matches pattern from regex pattern set</code></td>
      <td>文字列セット</td>
      <td>Block</td>
      <td>指定した <code>Host</code> ヘッダーに対するアクセスの場合、アクセスすることを拒否する。</td>
    </tr>
  </tbody>
</table>

<table>
  <thead>
    <tr>
      <th>Default Action</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Allow</td>
      <td>指定した <code>Host</code> ヘッダー以外に対するアクセスの場合、アクセスすることを許可する。</td>
    </tr>
  </tbody>
</table>

<br>

### AWS WAF マネージドルールによる防御

#### ▼ AWS WAF マネージドルールとは

AWS が事前に用意している防御ルールで、よくある `L7` に対するサイバー攻撃（例：SQL インジェクション、XSS、OS コマンドインジェクション）を防御できる。

#### ▼ マネージドルールの動作確認の必要性

マネージドルールを導入するときは、事前にルールのカウントを使用することが推奨である。

カウントで検知されたリクエストのほとんどが悪意のないものであれば、設定したマネージドルールの使用をやめる必要がある。

#### ▼ ブラウザを送信元とした場合

ブラウザを送信元とした場合、リクエストのヘッダーやボディはブラウザによって作成されるため、これに基づいた判断が必要である。

- ブラウザからのリクエスト自体が悪意判定されているか
- サイトの URL の記法が原因で悪意判定されているか
- 送信元の国名が『日本』であっても悪意判定されているか
- サイトに送信された全リクエストのうち、カウントで検知されたリクエスト数が多すぎないか

#### ▼ 連携するアプリケーションを送信元とした場合

アプリケーションを送信元とした場合、リクエストのヘッダーやボディは連携するアプリケーションによって作成されるため、これに基づいた判断が必要である。

<br>

## 11. サーバー証明書の管理

### Certificate Manager による防御

アプリケーションデータの暗号化のために、Certificate Manager (`L7`) を使用する。

リクエストを受信する AWS リソース (例：AWS ALB、Amazon Aurora Amazon RDS、Amazon CloudFront、Amazon EC2/Amazon ECS/Amazon EKS など) に紐づけられる。

安全性と利便性から、パブリックネットワークと信頼できるネットワーク (例：データセンター、プライベートネットワークなど) の境界を SSL/TLS 終端とすることが多い。

> - [Infrastructure protection - AWS Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/2023-10-03/framework/sec-infrastructure.html)

<br>

## 12. Systems Manager による接続

### AWS Systems Manager による防御

開発者が Amazon EC2 へリモート接続する方法として、AWS SSM Session Manager を採用する。

SSH 公開鍵認証を採用しないことにより、SSH 公開鍵を管理する負荷や漏洩のリスクを低減する。

> - [Infrastructure protection - AWS Well-Architected Framework](https://docs.aws.amazon.com/wellarchitected/2023-10-03/framework/sec-infrastructure.html)

<br>
