---
title: 【IT技術の知見】Certificate Manager
description: Certificate Managerを記録しています。
tags:
  - "3大クラウド"
  - "AWS"
  - "AWSリソース"
---

# Certificate Manager

## はじめに

本サイトにつきまして、[【IT技術の知見】はじめに - 俺の技術ノート](https://hiroki-it.github.io/tech-notebook/) をご認識のほど宜しくお願いいたします。

<br>

## 01. 概要

認証局から発行されたサーバー証明書を管理する。

<br>

## 02. 仕組み

### AWS リソースの連携例

AWS Certificate Managerで発行した証明書をAWS ALBのHTTPSリスナーに設定すると、AWS ALBでTLSを終端できる。

```mermaid
flowchart LR
    n1("AWS Certificate Manager")
    n2("AWS ALB")

    n1 <-->|TLS 終端に使う証明書を提供する| n2
```

### 認証局

#### ▼ AWS 認証局とは

認証局である ATS によって認証済みのサーバー証明書を管理できる。

<table>
  <thead>
    <tr>
      <th>サーバー提供者</th>
      <th>名前</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>中間認証局</td>
      <td>Amazon 認証局</td>
    </tr>
    <tr>
      <td>ルート認証局</td>
      <td>Starfield 認証局、Amazon 認証局</td>
    </tr>
  </tbody>
</table>

> - https://docs.aws.amazon.com/acm/latest/userguide/acm-certificate.html
> - [Repository \| Amazon Trust Services](https://www.amazontrust.com/repository/)
> - [SSLを改めて理解してから AWS Client VPN に挑む \| DevelopersIO](https://dev.classmethod.jp/articles/ssl-introduction-for-aws-client-vpn/#%25E5%25AE%259F%25E9%259A%259B%25E3%2581%25AB%25E8%25A6%258B%25E3%2581%25A6%25E3%2581%25BF%25E3%2582%258B)
> - [証明書って何だっけ？ 〜AWSの中間CA移行に備える〜 - Speaker Deck](https://speakerdeck.com/minorun365/zheng-ming-shu-tutehe-datuke-awsnozhong-jian-cayi-xing-nibei-eru?slide=10)

<br>

## 03. セットアップ

### Terraformによる構築

terraform-aws-modules の ACM モジュールを使用し、DNS 検証で公開証明書を発行する。

所有するドメイン名と、そのドメインの既存の Route 53 パブリックホストゾーンを指定する。

```terraform
module "acm" {
  source  = "terraform-aws-modules/acm/aws"
  version = "6.3.1"

  domain_name       = "app.example.com"
  zone_id           = "Z0123456789ABCDEFGHIJ"
  validation_method = "DNS"
}
```

> - [terraform-aws-modules/acm/aws (6.3.1) - Terraform Registry](https://registry.terraform.io/modules/terraform-aws-modules/acm/aws/6.3.1)

<br>

### ドメインの準備と検証方法の選択

#### ▼ ドメイン名

認証をリクエストするドメイン名を設定する。

<br>

#### ▼ 検証の方法

DNS 検証か E メール検証かを設定する。

<br>

## 04. ドメイン所有権の検証

### ドメイン検証

#### ▼ ドメイン検証とは

ドメインのサーバー証明書を作成するためには、そのドメインの所有者であることを証明する必要がある。

ドメインを購入できるサービス (例：AWS、GCP、GMO) に検証方法が用意されている。

> - [Validate domain ownership for AWS Certificate Manager public certificates - AWS Certificate Manager](https://docs.aws.amazon.com/acm/latest/userguide/domain-ownership-validation.html)
> - https://jp.globalsign.com/support/proceeding/147.html

#### ▼ 検証方法の変更

既存のサーバー証明書の検証方法は変更できない。

そのため、検証方法を変更した証明書を新しく発行し、これを紐付ける必要がある。

古い証明書は削除しておく。

> - https://aws.amazon.com/jp/premiumsupport/knowledge-center/switch-acm-certificate/

<br>

### DNS 検証

CM によって Amazon Route 53 へ自動作成される CNAME レコード値を使用して、ドメインの所有者であることを証明する。

証明書が失効しそうになったとき、CNAME レコード値が照合され、CM が証明書を再発行してくれる。

注意点として、ドメインを AWS 以外 (例：お名前ドットコム) で購入している場合は、NS レコード値を購入先のサービスのドメインレジストラに手作業で登録する必要があることに注意する。

> - [AWS Certificate Manager DNS validation - AWS Certificate Manager](https://docs.aws.amazon.com/acm/latest/userguide/dns-validation.html)
> - [お名前.comで取得したドメインをRoute53のネームサーバで管理設定してみた \| DevelopersIO](https://dev.classmethod.jp/articles/route53-domain-onamae/)

### E メール検証

ドメインの所有者にメールを送信し、これを承認することにより所有者であることを証明する。

ドメインを AWS 以外 (例：お名前ドットコム) で購入している場合は、そちらで設定したメールアドレス宛に確認メールを送信する。

> - [AWS Certificate Manager email validation - AWS Certificate Manager](https://docs.aws.amazon.com/acm/latest/userguide/email-validation.html)

<br>

## 05. サーバー証明書の管理

### セキュリティポリシー

許可するプロトコルを定義したルールこと。

SSL/TLS プロトコルを許可しており、対応できるバージョンが異なるため、ブラウザがそのバージョンの SSL/TLS プロトコルを使用できるかを認識しておく必要がある。

<table>
  <thead>
    <tr>
      <th>バージョン</th>
      <th style="text-align:center">Policy-2016-08</th>
      <th style="text-align:center">Policy-TLS-1-1</th>
      <th style="text-align:center">Policy-TLS-1-2</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Protocol-TLSv1</td>
      <td style="text-align:center">⭕️</td>
      <td style="text-align:center">✕</td>
      <td style="text-align:center">✕</td>
    </tr>
    <tr>
      <td>Protocol-TLSv1.1</td>
      <td style="text-align:center">⭕️</td>
      <td style="text-align:center">⭕️</td>
      <td style="text-align:center">✕</td>
    </tr>
    <tr>
      <td>Protocol-TLSv1.2</td>
      <td style="text-align:center">⭕️</td>
      <td style="text-align:center">⭕️</td>
      <td style="text-align:center">⭕️</td>
    </tr>
  </tbody>
</table>

<br>

### サーバー証明書の種類

DNS 検証または E メール検証によって、ドメインの所有者であることが証明されると、発行される。

サーバー証明書は、PKI による公開鍵検証に使用される。

<table>
  <thead>
    <tr>
      <th>証明書の種類</th>
      <th>説明</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>ワイルドカード証明書</td>
      <td>証明するドメイン名にワイルドカードを使用したもの。</td>
    </tr>
  </tbody>
</table>

<br>

### サーバー証明書の変更

#### ▼ サーバー証明書の確認

Chrome を例に挙げると、サーバー証明書は URL の鍵マークから確認できる。

CircleCI のサイトは、サーバー証明書のために AWS Certificate Manager を使用している。

![ssl_certificate_chrome](https://raw.githubusercontent.com/hiroki-it/tech-notebook-images/master/images/cloud_computing/ssl_certificate_chrome.png)

#### ▼ ダウンタイム

AWS ALB ではサーバー証明書の変更でダウンタイムは発生しない。

既存のセッションを維持 (調査していないが、スティッキーセッションの仕組み？) しつつ、新しいサーバー証明書が適用される。

Amazon CloudFront は謎...

> - https://aws.typepad.com/sajp/2014/04/elb-ssl.html

<br>

## 06. サーバー証明書の配置

### Amazon EC2/Amazon ECS/Amazon EKS の送信元

#### ▼ SSL/TLS 終端

HTTPS による SSL プロトコルを受け付けるネットワークの最終地点のことを、SSL/TLS 終端という。

サーバー証明書の配置場所は、SSL/TLS 終端をどこにするかで決める。

AWS の使用上、AWS Certificate Manager のサーバー証明書を配置できない AWS リソースに対しては、外部のサーバー証明書を手に入れて配置する。

トレードオフとして、アプリケーションデータの暗号化処理は通信速度が低下させる。

そのため、パブリックネットワークと信頼できるネットワーク (例：データセンター、プライベートネットワークなど) の境界を SSL/TLS 終端とすることが多い。

> - https://serverfault.com/a/1126428
> - https://www.reddit.com/r/aws/comments/aidrfn/comment/eenbc60/?utm_source=share&utm_medium=web3x&utm_name=web3xcss&utm_term=1&utm_content=share_button

#### ▼ Amazon Route 53 ➡️ AWS ALB、NLB の場合

AWS ALB で SSL/TLS 終端とする場合、Amazon EC2/Amazon ECS/Amazon EKS にサーバー証明書は不要である。

Amazon EC2/Amazon ECS/Amazon EKS で SSL/TLS 終端とする場合、Amazon EC2/Amazon ECS/Amazon EKS に AWS 以外で作成したサーバー証明書を配置する。

<table>
  <thead>
    <tr>
      <th>パターン<br>(Amazon Route 53 には必ず配置)</th>
      <th>SSL/TLS 終端<br>(HTTPS プロトコルの最終地点)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Amazon Route 53 ➡️ AWS ALB (AWS Certificate Manager のサーバー証明書) ➡️ Amazon EC2/Amazon ECS/Amazon EKS</td>
      <td>AWS ALB</td>
    </tr>
    <tr>
      <td>Amazon Route 53 ➡️ AWS ALB (AWS Certificate Manager のサーバー証明書) ➡️ Amazon EC2/Amazon ECS/Amazon EKS (AWS 以外のサーバー証明書)</td>
      <td>Amazon EC2/Amazon ECS/Amazon EKS</td>
    </tr>
    <tr>
      <td>Amazon Route 53 ➡️ AWS ALB (AWS Certificate Manager のサーバー証明書) ➡️ Lightsail (AWS 以外のサーバー証明書)</td>
      <td>Lightsail</td>
    </tr>
    <tr>
      <td>Amazon Route 53 ➡️ NLB (AWS Certificate Manager のサーバー証明書) ➡️ Amazon EC2/Amazon ECS/Amazon EKS (AWS 以外のサーバー証明書)</td>
      <td>Amazon EC2/Amazon ECS/Amazon EKS</td>
    </tr>
  </tbody>
</table>

> - [ALBとバックエンドEC2間をHTTPS通信させてみた \| DevelopersIO](https://dev.classmethod.jp/articles/alb-backend-https/#toc-1)

#### ▼ Amazon Route 53 ➡️ Load Balancer Controller 由来) の場合

AWS リソースには AWS Certificate Manager のサーバー証明書を紐づけられるが、Kubernetes リソースには AWS 以外のサーバー証明書 (Let’s Encrypt、Cert Manager、Istio) しか紐づけられない。

<table>
  <thead>
    <tr>
      <th>パターン<br>(Amazon Route 53 には必ず配置)</th>
      <th>SSL/TLS 終端<br>(HTTPS プロトコルの最終地点)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Amazon Route 53 ➡️ Load Balancer Controller (AWS Certificate Manager のサーバー証明書) ➡️︎ Service / Pod</td>
      <td>AWS ALB</td>
    </tr>
    <tr>
      <td>Amazon Route 53 ➡️ Load Balancer Controller (AWS Certificate Manager のサーバー証明書) ➡️ Service / Pod</td>
      <td>Ingress Controller</td>
    </tr>
    <tr>
      <td>Amazon Route 53 ➡️ Load Balancer Controller (AWS Certificate Manager のサーバー証明書) ➡️ Service / Pod (AWS 以外のサーバー証明書)</td>
      <td>Pod</td>
    </tr>
  </tbody>
</table>

> - [TLS-enabled Kubernetes clusters with ACM Private CA and Amazon EKS \| AWS Security Blog](https://aws.amazon.com/blogs/security/tls-enabled-kubernetes-clusters-with-acm-private-ca-and-amazon-eks-2/)
> - [Setting up end-to-end TLS encryption on Amazon EKS with the new AWS Load Balancer Controller \| Containers](https://aws.amazon.com/blogs/containers/setting-up-end-to-end-tls-encryption-on-amazon-eks-with-the-new-aws-load-balancer-controller/)

#### ▼ Amazon Route 53 ➡️ Amazon CloudFront の場合

Amazon CloudFront から AWS ALB に HTTPS リクエストを送信する場合、それぞれにサーバー証明書を配置する必要がある。

ただし、Amazon CloudFront はバージニア北部、AWS ALB は東京リージョンで証明書を作成する必要がある。

Amazon CloudFront に送信された HTTPS リクエストを AWS ALB へルーティングするために、両方に紐付ける証明書で承認するドメインは一致させる必要がある。

<table>
  <thead>
    <tr>
      <th>パターン<br>(Amazon Route 53 には必ず配置)</th>
      <th>SSL/TLS 終端<br>(HTTPS プロトコルの最終地点)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>Amazon Route 53 ➡️ Amazon CloudFront (AWS Certificate Manager のサーバー証明書) ➡️ AWS ALB (AWS Certificate Manager のサーバー証明書) ➡️ Amazon EC2/Amazon ECS/Amazon EKS</td>
      <td>AWS ALB</td>
    </tr>
    <tr>
      <td>Amazon Route 53 ➡️ Amazon CloudFront (AWS Certificate Manager のサーバー証明書) ➡️ Amazon EC2/Amazon ECS/Amazon EKS</td>
      <td>Amazon CloudFront</td>
    </tr>
    <tr>
      <td>Amazon Route 53 ➡️ Amazon CloudFront (AWS Certificate Manager のサーバー証明書) ➡️ Amazon S3</td>
      <td>Amazon CloudFront</td>
    </tr>
  </tbody>
</table>

#### ▼ Amazon Route 53 ➡️ Amazon EC2/Amazon ECS/Amazon EKS、AWS Lightsail の場合

Amazon Route 53 で SSL/TLS 終端とする場合、Amazon EC2/Amazon ECS/Amazon EKS にサーバー証明書は不要である。

Amazon EC2/Amazon ECS/Amazon EKS で SSL/TLS 終端とする場合、Amazon EC2/Amazon ECS/Amazon EKS に AWS 以外で作成したサーバー証明書を配置する。

<table>
  <thead>
    <tr>
      <th>パターン<br>(Amazon Route 53 には必ず配置)</th>
      <th>SSL/TLS 終端<br>(HTTPS プロトコルの最終地点)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td></td>
      <td></td>
    </tr>
    <tr>
      <td>Amazon Route 53 ➡️ Amazon EC2/Amazon ECS/Amazon EKS (AWS 以外のサーバー証明書)</td>
      <td>Amazon EC2/Amazon ECS/Amazon EKS</td>
    </tr>
    <tr>
      <td>Amazon Route 53 ➡️ Lightsail (AWS Certificate Manager のサーバー証明書)</td>
      <td>Lightsail</td>
    </tr>
    <tr>
      <td>Amazon Route 53 ➡️ Lightsail (AWS Certificate Manager のサーバー証明書)</td>
      <td>Lightsail</td>
    </tr>
  </tbody>
</table>

<br>

### Amazon EC2/Amazon ECS/Amazon EKS の後段

#### ▼ Amazon Aurora

Amazon Aurora RDS にサーバー証明書を紐づける。

Amazon EC2/Amazon ECS/Amazon EKS から Amazon Aurora RDS へのアプリケーションデータを暗号化できる。

> - [Rotating your SSL/TLS certificate - Amazon Aurora](https://docs.aws.amazon.com/AmazonRDS/latest/AuroraUserGuide/UsingWithRDS.SSL-certificate-rotation.html)

<br>
