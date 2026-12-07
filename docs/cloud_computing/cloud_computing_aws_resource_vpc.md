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

### AWS サービスの連携例

Amazon EC2からAmazon S3への通信は、Amazon VPCのルートテーブルに従い、ゲートウェイ型VPCエンドポイントを経由して転送できる。

```mermaid
flowchart LR
    subgraph vpc["Amazon VPC"]
        n1("Amazon EC2")
    end
    n3("Amazon S3")

    n1 -->|ルートテーブルに従いゲートウェイ型 VPC エンドポイントを経由して接続する| n3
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

## 08. VPC エンドポイントによる接続

### Amazon VPC エンドポイントとは

Amazon VPC のプライベートサブネット内のリソースが、Amazon VPC 外 (例：Amazon VPC 外 AWS リソース、他の Amazon VPC、AWS マーケットプレイスの外部サービス) に対して、リクエストを実行できるようにする。

Gateway 型と Interface 型がある。

Amazon VPC エンドポイントを使用しない場合、プライベートサブネット内からのリクエストには、Internet Gateway と AWS NAT Gateway を使用する必要がある。

![vpc_endpoint](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/vpc_endpoint.png)

<br>

### Amazon VPC エンドポイントと AWS NAT Gateway の料金比較

AWS NAT Gateway の代わりに Amazon VPC エンドポイントを使用すると、料金が少しだけ安くなる。また、Amazon VPC 外 AWS リソースとの通信がより安全になる。

<br>

### エンドポイントタイプ

#### ▼ Interface 型

サービス名は、『プライベートリンク』ともいう。

実体はプライベート IP アドレスを持つ ENI であり、ENI が AWS リソースからリクエストを受信する。

もし、このプライベート IP アドレスにプライベート DNS を紐付ける場合は、Amazon VPC の `enableDnsHostnames` オプションと `enableDnsSupport` オプションを有効化する必要がある。

> - [DNS attributes for your VPC - Amazon Virtual Private Cloud](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-dns.html#vpc-dns-support)
> - [Interface VPC Endpoint(PrivateLink)を使用してAmazon Athenaに接続する](https://zenn.dev/momota/articles/b571b763575120)

**＊リソース例＊**

Amazon S3、DynamoDB 以外のすべてのリソース

#### ▼ Gateway 型

ルートテーブルの定義に従う。

実体は Amazon VPC エンドポイントであり、Amazon VPC エンドポイントが AWS リソースからリクエストを受信する。

**＊リソース例＊**

Amazon S3、DynamoDB のみ

> - https://docs.aws.amazon.com/vpc/latest/privatelink/vpce-gateway.html
> - https://yassanabc.com/2022/02/17/%E3%80%90vpc%E3%82%A8%E3%83%B3%E3%83%89%E3%83%9D%E3%82%A4%E3%83%B3%E3%83%88%E3%80%91gateway%E5%9E%8B%E3%81%A8interface%E5%9E%8B%E3%81%AE%E9%81%95%E3%81%84%E3%80%90s3%E3%80%91/

<br>

## 09. インターネットゲートウェイ

### Internet Gateway とは

NAT 処理 (DNAT、SNAT) を実行し、パブリック IP アドレス (Amazon VPC 外の IP アドレス) とプライベート IP アドレス (Amazon VPC 内の IP アドレス) を相互変換する。

`1` 個のパブリック IP に対して、`1` 個のプライベート IP を紐付けられる。

つまり、Amazon VPC 内の複数のインスタンスからのリクエストを、複数のパブリック IP アドレスで送信する。

![internet-gateway_nat-gateway](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/internet-gateway_nat-gateway.png)

> - [Attach multiple IPs to a NAT Gateway to scale your egress traffic pattern \| Networking & Content Delivery](https://aws.amazon.com/blogs/networking-and-content-delivery/attach-multiple-ips-to-a-nat-gateway-to-scale-your-egress-traffic-pattern/)
> - https://docs.aws.amazon.com/vpc/latest/userguide/Amazon VPC_Internet_Gateway.html
> - [【図解/AWS】インターネットGWとNAT-GWの違い〜各メリット、パブリックサブネットとは〜 \| SEの道標](https://milestone-of-se.nesuke.com/sv-advanced/aws/internet-nat-gateway/)

<br>

### DNAT 処理

Internet Gateway の DNAT 処理では、Amazon VPC 外からリクエストを受信し、その送信元 IP アドレスをプライベート IP アドレスに変換する。

AWS NAT Gateway からのリクエストであれば、送信元 IP アドレスを AWS NAT Gateway の Elastic IP アドレスに変換する。

一方で、宛先 IP アドレスや宛先ポート番号は変換しない。

> - [【図解/AWS】インターネットGWとNAT-GWの違い〜各メリット、パブリックサブネットとは〜 \| SEの道標](https://milestone-of-se.nesuke.com/sv-advanced/aws/internet-nat-gateway/)

<br>

### SNAT 処理

Internet Gateway の SNAT 処理では、Amazon VPC 内からリクエストを受信し、その送信元 IP アドレスをパブリック IP アドレスに変換する。

一方で、宛先 IP アドレスや宛先ポート番号は変換しない。

![internet-gateway_nat-gateway_snat](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/internet-gateway_nat-gateway_snat.png)

> - [Attach multiple IPs to a NAT Gateway to scale your egress traffic pattern \| Networking & Content Delivery](https://aws.amazon.com/blogs/networking-and-content-delivery/attach-multiple-ips-to-a-nat-gateway-to-scale-your-egress-traffic-pattern/)

<br>

## 10. 仮想プライベートゲートウェイ

仮想プライベートゲートウェイと、指定した相手のネットワークの機器の間に、IPsec トンネルを常時張っておく。

リクエストを受信するときは、相手からの通信を、トンネル経由で VPC 内の internal NLB や internal ALBで受ける。

リクエストを送信するときは、private NAT Gateway で送信元を専用アドレスに変えてから、トンネル経由で送る。

<br>

## 10. NAT ゲートウェイ

### AWS NAT Gateway とは

SNAT 処理 (SNAT 処理のみで、DNAT 処理は持たない) を実行し、受信したリクエストの送信元 IP アドレスをプライベート IP アドレス (Amazon VPC 内の IP アドレス) に変換する。

また、Internet Gateway を使用して、このプライベート IP アドレスをパブリック IP アドレスに変換する。

`1` 個のパブリック IP に対して、複数のプライベート IP を紐付けられる。

このときのパブリック IP は、Elastic IP である。

つまり、Amazon VPC 内の複数のインスタンスからのリクエストを、`1` 個のパブリック IP アドレスで送信する。

そのため、送信元はこのパブリック IP アドレスになる。

![internet-gateway_nat-gateway](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/internet-gateway_nat-gateway.png)

> - [NAT gateways - Amazon Virtual Private Cloud](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-gateway.html#nat-gateway-basics)
> - [Attach multiple IPs to a NAT Gateway to scale your egress traffic pattern \| Networking & Content Delivery](https://aws.amazon.com/blogs/networking-and-content-delivery/attach-multiple-ips-to-a-nat-gateway-to-scale-your-egress-traffic-pattern/)
> - [【図解/AWS】インターネットGWとNAT-GWの違い〜各メリット、パブリックサブネットとは〜 \| SEの道標](https://milestone-of-se.nesuke.com/sv-advanced/aws/internet-nat-gateway/)

<br>

### SNAT 処理

AWS NAT Gateway の SNAT 処理では、プライベートサブネットからリクエストを受信し、その送信元 IP アドレスをプライベート IP アドレスに変換する。

また、Internet Gateway を使用して、このプライベート IP アドレスをパブリック IP アドレスに変換する。

一方で、宛先 IP アドレスや宛先ポート番号は変換しない。

![internet-gateway_nat-gateway_snat](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/internet-gateway_nat-gateway_snat.png)

> - [Attach multiple IPs to a NAT Gateway to scale your egress traffic pattern \| Networking & Content Delivery](https://aws.amazon.com/blogs/networking-and-content-delivery/attach-multiple-ips-to-a-nat-gateway-to-scale-your-egress-traffic-pattern/)

<br>

## 11. NAT インスタンス

### NAT Amazon EC2 インスタンスとは

専用の AMI から作成した EC2 で、NAT 処理 (SNAT 処理のみで、DNAT 処理は持たない) を持つ。

> - [Compare NAT gateways and NAT instances - Amazon Virtual Private Cloud](https://docs.aws.amazon.com/vpc/latest/userguide/vpc-nat-comparison.html)
> - [AWS VPCのNATインスタンスとNATゲートウェイ](<https://zenn.dev/yoshinori_satoh/articles/aws-nat-pattern#nat%E3%82%A4%E3%83%B3%E3%82%B9%E3%82%BF%E3%83%B3%E3%82%B9(ec2)>)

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

### Amazon VPC エンドポイントサービス

#### ▼ Amazon VPC エンドポイントサービスとは

Amazon VPC エンドポイントとは異なる能力なので注意する。

Interface 型の Amazon VPC エンドポイント (プライベートリンク) を NLB に紐付けることにより、『一対多』の関係で、『異なる Amazon VPC 間』の双方向通信を可能にする。

エンドポイントのサービス名は、『`com.amazonaws.vpce.ap-northeast-1.vpce-svc-*****`』になる。

Amazon API Gateway の Amazon VPC リンクは、Amazon VPC エンドポイントサービスに相当する。

![vpc-endpoint-service](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/vpc-endpoint-service.png)

<br>

### Transit Gateway

#### ▼ Transit Gateway とは

『多対多』の関係で、『異なる Amazon VPC 間』や『Amazon VPC と Direct Connect 間』の双方向通信を可能にする。

クラウドルーターとして働く。

Direct Connect がオンプレミスとの通信機能を持つため、Transit Gateway と Direct Connect を組み合わせれば、Amazon VPC とオンプレミスを接続できる。

![transit-gateway](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/transit-gateway.png)

> - [AWS Transit Gateway design best practices - Amazon VPC](https://docs.aws.amazon.com/vpc/latest/tgw/tgw-best-design-practices.html)
> - [AWS Transit Gatewayとは？特徴やユースケース、料金を解説 \| アシスト](https://www.ashisuto.co.jp/db_blog/article/aws-transitgateway.html)

#### ▼ AWS 間

AWS 間の通信の場合、アプリケーションデータを自動的に暗号化する。

> - [What is AWS Transit Gateway for Amazon VPC? - Amazon VPC](https://docs.aws.amazon.com/vpc/latest/tgw/what-is-transit-gateway.html)

<br>

### Amazon VPC Lattice

Amazon EC2、Amazon ECS、Amazon EKS、AWS Lambda 間を接続する。

![vpc-lattice](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/vpc-lattice.png)

> - [Amazon VPC Latticeが一般提供されたので試してみた - yuj1osm's tech blog](https://yuj1osm.hatenablog.com/entry/2023/04/16/170124)
> - [Amazon VPC Lattice が GA したので Lattice 経由で Lambda を呼んでみた #AWS - Qiita](https://qiita.com/k-sasaki-hisys-biz/items/28ba5762aa9544694021)
> - [しれっと登場したVPC Latticeって何者!? よく分からんから3行で頼む！ #AWS - Qiita](https://qiita.com/minorun365/items/7f73aa1fe1ef2ca0c2c7#%E3%82%BF%E3%83%BC%E3%82%B2%E3%83%83%E3%83%88%E3%82%B0%E3%83%AB%E3%83%BC%E3%83%97)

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

## 14. セキュリティグループによる通信制御

### セキュリティグループとは

アプリケーションのクラウドパケットフィルタリング型ファイアウォール (`L2`～`L4` を防御) として働く。

リクエスト (プライベートネットワーク向き通信) では、プロトコルや受信元 IP アドレスを設定できる。

また、リクエスト (パブリックネットワーク向き通信) では、プロトコルや宛先プロトコルを設定できる。

<br>

### セキュリティグループの設定

#### ▼ コンソール画面の場合

リクエストを許可するルールとアウトバウンドルールを設定できる。

特定のセキュリティグループに紐付けられている AWS リソースを見つけたい場合は、ENI でセキュリティグループの ID を検索する。

インスタンス ID や説明文から、いずれの AWS リソースが紐づいているか否かを確認する。

<br>

#### ▼ 送信元 IP アドレスの指定

##### ▼ セキュリティグループ ID の紐付け

許可する送信元 IP アドレスにセキュリティグループ ID を設定した場合、そのセキュリティグループが紐付けられている ENI と、この ENI に紐付けられたリソースからのトラフィックを許可できる。

リソースの IP アドレスが動的に変化する場合、有効な方法である。

> - https://docs.aws.amazon.com/vpc/latest/userguide/Amazon VPC_SecurityGroups.html#DefaultSecurityGroup

##### ▼ 自己参照

許可する送信元 IP アドレスに、自分自身のセキュリティグループ ID を設定した場合、同じセキュリティグループが紐付けられている同士で通信できるようになる。

> - https://stackoverflow.com/questions/51565372/self-referencing-aws-security-groups

<br>
