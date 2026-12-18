---
title: 【IT技術の知見】Amazon VPC
description: Amazon VPCの知見を記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Amazon VPC

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

クラウドプライベートネットワークとして働く。

プライベート IP アドレスが割り当てられた、Amazon VPC と呼ばれるプライベートネットワーク (`L3`) を仮想的に作成できる。

異なる AZ に渡って EC2 を立ちあげることによって、クラウドサーバーをデュアル化できる。

EKS の場合、Amazon VPC (`L3`) 上に Amazon VPC CNI を配置することにより、クラスターネットワークを作成できる。

![vpc_network-scope](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/vpc_network-scope.png)

> - https://pages.awscloud.com/rs/112-TZM-766/images/AWS-08_AWS_Summit_Online_2020_NET01.pdf
> - https://d1.awsstatic.com/webinars/jp/pdf/services/20180515_AWS-BlackBelt_Networking-for-RFP.pdf#page=51

<br>

## 02. 仕組み

### AWS リソースの連携例

Amazon EC2からAmazon S3への通信は、Amazon VPCのルートテーブルに従い、ゲートウェイ型VPCエンドポイントを経由して転送できる。

```mermaid
flowchart LR
    subgraph vpc["Amazon VPC"]
        n1("Amazon EC2")
    end
    n3("Amazon S3")

    n1 <-->|ルートテーブルに従いゲートウェイ型 VPC エンドポイントを経由して接続する| n3
```

## 03. セットアップ

### Terraformによる構築

terraform-aws-modules の VPC モジュールを使用し、2 つの AZ にパブリックサブネットとプライベートサブネットを作成する。

AWS プロバイダーのリージョンは ap-northeast-1 とし、この例では NAT Gateway を作成しない。

```terraform
module "vpc" {
  source  = "terraform-aws-modules/vpc/aws"
  version = "6.7.3"

  name = "foo-vpc"
  azs  = ["ap-northeast-1a", "ap-northeast-1c"]

  public_subnets  = ["10.0.1.0/24", "10.0.2.0/24"]
  private_subnets = ["10.0.11.0/24", "10.0.12.0/24"]
}
```

> - [terraform-aws-modules/vpc/aws (6.7.3) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/vpc/aws/6.7.3)

<br>

## 04. IP アドレスの割り当て

### IP アドレスの種類

<table>
  <thead>
    <tr>
      <th>IP アドレスの種類</th>
      <th>手動/自動</th>
      <th>グローバル/プライベート</th>
      <th>特徴</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>パブリック IP アドレス</td>
      <td>自動</td>
      <td>グローバル</td>
      <td>動的 IP アドレス</td>
      <td>動的な IP アドレスのため、インスタンスを再作成すると変化する。</td>
    </tr>
    <tr>
      <td>プライベート IP アドレス</td>
      <td>手動/自動</td>
      <td>プライベート</td>
      <td>動的 IP アドレス</td>
      <td>動的な IP アドレスのため、インスタンスを再作成すると変化する。</td>
    </tr>
    <tr>
      <td>Elastic IP</td>
      <td>手動</td>
      <td>グローバル</td>
      <td>静的 IP アドレス</td>
      <td>静的な IP アドレスのため、インスタンスを再作成しても保持される。</td>
    </tr>
  </tbody>
</table>

> - [EC2 における Public IP と Elastic IPの違いに関して](https://awsjp.com/AWS/hikaku/Elastic-IP_Public-IP-hikaku.html)
> - https://qiita.com/masato930/items/ba242f0171a76ce0994f

### DNS 名の割り当て

Amazon VPC 内で作成されたインスタンスにはパブリック IP アドレスが自動的に割り当てられるが、IP アドレスにマッピングされた DNS 名を持たない。

`enableDnsHostnames` オプションと `enableDnsSupport` オプションと有効化すると、インスタンスに DNS 名が割り当てられるようになる。

> - [DNS attributes for your VPC - Amazon Virtual Private Cloud](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-dns.html#vpc-dns-support)
> - [DNS attributes for your VPC - Amazon Virtual Private Cloud](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-dns.html#vpc-dns-updating)

### 紐付け

<table>
  <thead>
    <tr>
      <th>紐付け名</th>
      <th>補足</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>EC2 との紐付け</td>
      <td>非推奨の方法である。<br>- <a href="https://docs.aws.amazon.com/vpc/latest/userguide/vpc-eips.html#vpc-eip-overview">https://docs.aws.amazon.com/vpc/latest/userguide/vpc-eips.html#vpc-eip-overview</a></td>
    </tr>
    <tr>
      <td>ENI との紐付け</td>
      <td>推奨の方法である。<br>- <a href="https://docs.aws.amazon.com/vpc/latest/userguide/vpc-eips.html#vpc-eip-overview">https://docs.aws.amazon.com/vpc/latest/userguide/vpc-eips.html#vpc-eip-overview</a></td>
    </tr>
  </tbody>
</table>

<br>

## 05. サブネットによるネットワーク分割

### Amazon VPC サブネットとは

クラウドプライベートネットワークのセグメントとして働く。

<br>

### サブネットの種類

#### ▼ パブリックサブネットとは

LAN 内の非武装地帯に相当する。

#### ▼ プライベートサブネットとは

LAN 内の内部ネットワークに相当する。

サブネット外からのインバンド通信を受け付けないようするために、ALB のルーティング先にサブネットを設定しないようにすれば、そのサブネットはプライベートサブネットとして動作する。

ただし、サブネット内からサブネット外へのリクエストは許可しても問題なく、その場合はルートテーブルに AWS NAT Gateway を設定する必要がある。

![public-subnet_private-subnet](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/public-subnet_private-subnet.png)

<br>

## 06. ネットワーク ACL による通信制御

### Network ACL とは

サブネットのクラウドパケットフィルタリング型ファイアウォール (`L2`～`L4` を防御) として働く。

ルートテーブルとサブネットの間に配置され、ルートテーブルよりも先に評価される。

双方向のインバウンドルールとアウトバウンドルールを決める。

![network-acl](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/network-acl.png)

<br>

### ACL ルール

ルールは上から順に適用される。

例えば、ルールが以下だったとする。

ルール `100` が最初に適用され、サブネットへの全送信元 IP アドレス (`0.0.0.0/0`) を許可していることになる。

<table>
  <thead>
    <tr>
      <th>インバウンドルール番号</th>
      <th>タイプ</th>
      <th>プロトコル</th>
      <th>ポート範囲</th>
      <th>送信元</th>
      <th>許可／拒否</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>100</code></td>
      <td>すべてのトラフィック</td>
      <td>すべて</td>
      <td>すべて</td>
      <td><code>0.0.0.0/0</code></td>
      <td>ALLOW</td>
    </tr>
    <tr>
      <td><code>*</code></td>
      <td>すべてのトラフィック</td>
      <td>すべて</td>
      <td>すべて</td>
      <td><code>0.0.0.0/0</code></td>
      <td>DENY</td>
    </tr>
  </tbody>
</table>

<table>
  <thead>
    <tr>
      <th>アウトバウンドルール番号</th>
      <th>タイプ</th>
      <th>プロトコル</th>
      <th>ポート範囲</th>
      <th>宛先</th>
      <th>許可／拒否</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><code>100</code></td>
      <td>すべてのトラフィック</td>
      <td>すべて</td>
      <td>すべて</td>
      <td><code>0.0.0.0/0</code></td>
      <td>ALLOW</td>
    </tr>
    <tr>
      <td><code>*</code></td>
      <td>すべてのトラフィック</td>
      <td>すべて</td>
      <td>すべて</td>
      <td><code>0.0.0.0/0</code></td>
      <td>DENY</td>
    </tr>
  </tbody>
</table>

<br>

## 07. ルートテーブルによる経路制御

### ルートテーブルとは

クラウドルーターのマッピングテーブルとして働く。

サブネットに紐付けることにより、サブネット内からサブネット外に出るリクエストのルーティングを制御する。

注意点として、Network ACL よりも後に評価される。

> - https://docs.aws.amazon.com/vpc/latest/userguide/Amazon VPC_Route_Tables.html#RouteTables

<table>
  <thead>
    <tr>
      <th style="text-align:center">Destination (宛先の IP の範囲)</th>
      <th style="text-align:center">Target</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td style="text-align:center"><code>*.*.*.*/*</code></td>
      <td style="text-align:center">Destination の範囲内だった場合の宛先</td>
    </tr>
  </tbody>
</table>

<br>

### ルートテーブルの種類

#### ▼ メインルートテーブル

Amazon VPC の作成時に自動的に作成される。

どのルートテーブルにも紐付けられていないサブネットのルーティングを設定する。

#### ▼ カスタムルートテーブル

特定のサブネットのルーティングを設定する。

<br>

## 12. VPC 間およびオンプレミスとの接続

### Amazon VPC ピアリング接続

異なる Amazon VPC のネットワークを接続する。

![vpc_peering](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/vpc_peering.png)

#### ▼ Amazon VPC ピアリング接続とは

『一対一』の関係で、『異なる Amazon VPC 間』の双方向通信を可能にする。

#### ▼ Amazon VPC ピアリング接続の可否

Amazon VPC に複数の IPv4 CIDR ブロック ブロックがあり、1 つでも 同じ CIDR ブロック ブロックがある場合は、Amazon VPC ピアリング接続はできない。

<table>
  <thead>
    <tr>
      <th>アカウント</th>
      <th>Amazon VPC のあるリージョン</th>
      <th>Amazon VPC 内の CIDR ブロック</th>
      <th>接続の可否</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td rowspan="2">同じ/異なる</td>
      <td rowspan="2">同じ/異なる</td>
      <td>すべて異なる</td>
      <td>⭕️</td>
    </tr>
    <tr>
      <td>同じものが 1 つでもある</td>
      <td>✕</td>
    </tr>
  </tbody>
</table>

![vpc_peering_unavailable_1](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/vpc_peering_unavailable_1.png)

たとえ、IPv6 が異なっていても、同様である。

![vpc_peering_unavailable_2](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/vpc_peering_unavailable_2.png)

<br>

### Transit Gateway

詳細は、[Transit Gateway](cloud_computing_aws_resource_transit_gateway.md) を参照せよ。

<br>

### 各サービスの比較

<table>
  <thead>
    <tr>
      <th>能力</th>
      <th style="text-align:center">Amazon VPC ピアリング接続</th>
      <th style="text-align:center">Amazon VPC エンドポイントサービス</th>
      <th style="text-align:center">Transit gateway</th>
      <th style="text-align:center">Amazon VPC Lattice</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>通信できる Amazon VPC 数</td>
      <td style="text-align:center">一対一</td>
      <td style="text-align:center">一対一<br>一対多</td>
      <td style="text-align:center">一対一<br>一対多<br>多対多</td>
      <td style="text-align:center">一対一<br>一対多<br>多対多</td>
    </tr>
    <tr>
      <td>通信できる IP アドレスの種類</td>
      <td style="text-align:center">IPv4、IPv6</td>
      <td style="text-align:center">IPv4</td>
      <td style="text-align:center">IPv4、IPv6</td>
      <td style="text-align:center">IPv4、IPv6</td>
    </tr>
    <tr>
      <td>通信できるリソース</td>
      <td style="text-align:center">制限なし</td>
      <td style="text-align:center">NLB で <code>L4</code> ルーティングできる AWS リソースのみ</td>
      <td style="text-align:center">制限なし</td>
      <td style="text-align:center">ALB で <code>L7</code> ルーティングできる AWS リソースのみ<br>(例：EC2、IP アドレス、AWS Lambda、Kubernetes の Pod など)</td>
    </tr>
    <tr>
      <td>CIDR ブロックが Amazon VPC 間で被ることによる通信の可否</td>
      <td style="text-align:center">×︎</td>
      <td style="text-align:center">⭕</td>
      <td style="text-align:center">×︎</td>
      <td style="text-align:center">⭕</td>
    </tr>
    <tr>
      <td>クロスアカウント</td>
      <td style="text-align:center">⭕</td>
      <td style="text-align:center">⭕</td>
      <td style="text-align:center">⭕</td>
      <td style="text-align:center">⭕</td>
    </tr>
    <tr>
      <td>クロスリージョン</td>
      <td style="text-align:center">⭕</td>
      <td style="text-align:center">×︎</td>
      <td style="text-align:center">⭕</td>
      <td style="text-align:center">⭕</td>
    </tr>
    <tr>
      <td>Amazon VPC 間</td>
      <td style="text-align:center">⭕</td>
      <td style="text-align:center">⭕</td>
      <td style="text-align:center">⭕</td>
      <td style="text-align:center">⭕</td>
    </tr>
    <tr>
      <td>Amazon VPC-オンプレミス間</td>
      <td style="text-align:center">×︎</td>
      <td style="text-align:center">×︎</td>
      <td style="text-align:center">⭕</td>
      <td style="text-align:center">×︎</td>
    </tr>
  </tbody>
</table>

<br>

## 13. フローログ

Amazon VPC 内の ENI を通過するパケットをキャプチャできる。

```bash
version account-id       interface-id  srcaddr           dstaddr         srcport         dstport        protocol   packets    bytes     start            end               action log-status
2       <AWSアカウントID>  eni-<ENIのID>  <送信元IPアドレス>  <宛先IPアドレス> <送信元ポート番号> <宛先ポート番号> <プロトコル> <パケット数> <バイト数> <開始タイムスタンプ> <終了タイムスタンプ> ACCEPT OK
...
```

> - [Logging IP traffic using VPC Flow Logs - Amazon Virtual Private Cloud](https://docs.aws.amazon.com/vpc/latest/userguide/flow-logs.html)
> - [VPC Flow Logs で取得したフローログを CloudWatch Logs に発行する - technical notes](https://kikuchitk7.hatenablog.com/entry/2022/03/28/152414)

<br>
